import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap, tap } from 'rxjs';
import { FilialiService } from '../../core/api/filiali.service';
import { NoleggiService } from '../../core/api/noleggi.service';
import { VeicoliService } from '../../core/api/veicoli.service';
import { AuthService } from '../../core/auth/auth.service';
import { Filiale, Veicolo } from '../../core/models/api.models';
import { ProfileService } from '../../core/state/profile.service';
import { ToastService } from '../../core/ui/toast.service';
import { addDaysIso, diffDays, isIso, todayIso } from '../../core/dates';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';

/** Devono combaciare con le regole del backend (NoleggioService). */
const DURATA_MAX_GIORNI = 90;

@Component({
  selector: 'app-vehicle-detail',
  imports: [ReactiveFormsModule, RouterLink, CurrencyPipe, DecimalPipe, LoaderComponent, EmptyStateComponent],
  templateUrl: './vehicle-detail.component.html',
  styleUrl: './vehicle-detail.component.scss',
})
export class VehicleDetailComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly veicoliApi = inject(VeicoliService);
  private readonly filialiApi = inject(FilialiService);
  private readonly noleggiApi = inject(NoleggiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly auth = inject(AuthService);
  protected readonly profile = inject(ProfileService);

  // Da route e query param (withComponentInputBinding)
  readonly id = input.required<string>();
  readonly dataInizio = input<string>();
  readonly dataFine = input<string>();

  protected readonly today = todayIso();
  protected readonly vehicle = signal<Veicolo | null>(null);
  protected readonly filiali = signal<Filiale[]>([]);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly submitting = signal(false);

  protected readonly form = this.fb.group({
    dataRitiro: [this.today, Validators.required],
    dataConsegna: [addDaysIso(this.today, 3), Validators.required],
    idSedeConsegna: [0, [Validators.required, Validators.min(1)]],
  });

  // valueChanges emette valori Partial: li rileggiamo completi e tipizzati con getRawValue()
  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { requireSync: true },
  );

  /** Giorni fatturati: il server usa max(1, giorni tra ritiro e consegna). */
  protected readonly days = computed(() => {
    const { dataRitiro, dataConsegna } = this.formValue();
    if (!isIso(dataRitiro) || !isIso(dataConsegna)) return 0;
    return Math.max(1, diffDays(dataRitiro, dataConsegna));
  });

  protected readonly estimate = computed(() => (this.vehicle()?.tariffaGiornaliera ?? 0) * this.days());

  protected readonly dateError = computed<string | null>(() => {
    const { dataRitiro, dataConsegna } = this.formValue();
    if (!isIso(dataRitiro) || !isIso(dataConsegna)) return 'Inserisci le date di ritiro e consegna.';
    if (dataRitiro < this.today) return 'La data di ritiro non può essere nel passato.';
    if (dataConsegna < dataRitiro) return 'La consegna non può precedere il ritiro.';
    if (dataConsegna <= this.today) return 'La data di consegna deve essere futura.';
    if (diffDays(dataRitiro, dataConsegna) > DURATA_MAX_GIORNI) {
      return `Durata massima del noleggio: ${DURATA_MAX_GIORNI} giorni.`;
    }
    return null;
  });

  /** null = non verificata (date non valide), true/false = esito del controllo sul server. */
  protected readonly availability = signal<boolean | null>(null);
  protected readonly checking = signal(false);

  private readonly period = computed(() => {
    if (!this.vehicle() || this.dateError()) return null;
    const { dataRitiro, dataConsegna } = this.formValue();
    return { dataRitiro, dataConsegna };
  });

  protected readonly canBook = computed(
    () =>
      !!this.vehicle()?.disponibile &&
      !this.dateError() &&
      this.form.valid &&
      this.availability() !== false &&
      !this.submitting(),
  );

  constructor() {
    // Controllo "libero nel periodo?" mentre l'utente cambia le date (con debounce)
    toObservable(this.period)
      .pipe(
        debounceTime(300),
        distinctUntilChanged((a, b) => a?.dataRitiro === b?.dataRitiro && a?.dataConsegna === b?.dataConsegna),
        tap((p) => {
          this.availability.set(null);
          this.checking.set(!!p);
        }),
        switchMap((p) =>
          p
            ? this.veicoliApi.findDisponibili({ dataInizio: p.dataRitiro, dataFine: p.dataConsegna }, true).pipe(
              map((list) => list.some((v) => v.id === Number(this.id()))),
              catchError(() => of(null)),
            )
            : of(null),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((ok) => {
        this.availability.set(ok);
        this.checking.set(false);
      });
  }

  ngOnInit() {
    const inizio = this.dataInizio();
    const fine = this.dataFine();
    if (isIso(inizio) && isIso(fine)) {
      this.form.patchValue({ dataRitiro: inizio, dataConsegna: fine });
    }

    this.veicoliApi
      .findById(Number(this.id()), true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (v) => {
          this.vehicle.set(v);
          // Default: riconsegna nella stessa filiale del ritiro
          this.form.patchValue({ idSedeConsegna: v.idFiliale });
          this.loading.set(false);
        },
        error: () => {
          this.notFound.set(true);
          this.loading.set(false);
        },
      });

    this.filialiApi
      .findAll(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (list) => this.filiali.set(list), error: () => {} });
  }

  protected book() {
    const v = this.vehicle();
    if (!v) return;

    if (!this.auth.authenticated()) {
      void this.auth.login();
      return;
    }
    if (!this.profile.readyToBook()) {
      void this.router.navigate(['/profilo']);
      return;
    }
    if (!this.canBook()) return;

    const { dataRitiro, dataConsegna, idSedeConsegna } = this.form.getRawValue();
    this.submitting.set(true);
    this.noleggiApi
      .create({
        idVeicolo: v.id,
        // Il backend richiede il ritiro nella filiale in cui il veicolo si trova ora
        idSedeRitiro: v.idFiliale,
        idSedeConsegna,
        dataRitiro,
        dataConsegna,
      })
      .subscribe({
        next: (n) => {
          this.toast.success('Prenotazione creata! Completa ora il pagamento.');
          void this.router.navigate(['/noleggi', n.id], { queryParams: { pay: 1 } });
        },
        error: () => this.submitting.set(false), // il messaggio lo mostra l'interceptor
      });
  }
}
