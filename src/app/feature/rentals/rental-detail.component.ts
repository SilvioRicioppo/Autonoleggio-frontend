import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { NoleggiService } from '../../core/api/noleggi.service';
import { PagamentiService } from '../../core/api/pagamenti.service';
import { AuthService } from '../../core/auth/auth.service';
import {
  METODI_PAGAMENTO,
  METODO_PAGAMENTO_META,
  MetodoPagamento,
  Noleggio,
  Pagamento,
} from '../../core/models/api.models';
import { ProfileService } from '../../core/state/profile.service';
import { ConfirmService } from '../../core/ui/confirm.service';
import { ToastService } from '../../core/ui/toast.service';
import { todayIso } from '../../core/dates';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { ModalComponent } from '../../shared/modal.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

const STEPS = [
  { stato: 'PRENOTATO', label: 'Prenotato' },
  { stato: 'IN_CORSO', label: 'In corso' },
  { stato: 'CONCLUSO', label: 'Concluso' },
] as const;

/** Dettaglio di un noleggio: lo usano sia il cliente (proprietario) sia l'admin, con azioni diverse. */
@Component({
  selector: 'app-rental-detail',
  imports: [
    CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink,
    LoaderComponent, EmptyStateComponent, ModalComponent, StatusBadgeComponent,
  ],
  templateUrl: './rental-detail.component.html',
  styleUrl: './rental-detail.component.scss',
})
export class RentalDetailComponent implements OnInit {
  private readonly noleggiApi = inject(NoleggiService);
  private readonly pagamentiApi = inject(PagamentiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly profile = inject(ProfileService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  readonly id = input.required<string>();
  /** ?pay=1 -> apre subito il dialog di pagamento (arrivo dalla prenotazione). */
  readonly pay = input<string>();

  protected readonly rental = signal<Noleggio | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly busy = signal(false);

  protected readonly payOpen = signal(false);
  protected readonly method = signal<MetodoPagamento>('CARTA_CREDITO');
  protected readonly metodi = METODI_PAGAMENTO;
  protected readonly metodoMeta = METODO_PAGAMENTO_META;

  protected readonly finishOpen = signal(false);
  protected readonly kmFinali = new FormControl<number | null>(null, {
    validators: [Validators.required, Validators.min(0)],
  });

  protected readonly steps = STEPS;
  protected readonly today = todayIso();

  protected readonly isAdmin = computed(() => this.auth.isAdmin());
  protected readonly isOwner = computed(() => {
    const r = this.rental();
    return !!r && this.profile.profile()?.id === r.idUtente;
  });
  protected readonly backLink = computed(() => (this.isAdmin() && !this.isOwner() ? '/admin/noleggi' : '/noleggi'));

  private readonly stepIndex = computed(() => {
    const s = this.rental()?.stato;
    return STEPS.findIndex((x) => x.stato === s);
  });
  protected stepClass(i: number): string {
    const cur = this.stepIndex();
    return i < cur ? 'done' : i === cur ? 'current' : '';
  }

  /** Un pagamento "vivo" (completato o in attesa) impedisce di pagare di nuovo. */
  protected readonly livePayment = computed(() =>
    this.rental()?.pagamenti.find((p) => p.stato === 'COMPLETATO' || p.stato === 'IN_ATTESA') ?? null,
  );
  protected readonly canPay = computed(() => {
    const r = this.rental();
    return !!r && (r.stato === 'PRENOTATO' || r.stato === 'IN_CORSO') && !this.livePayment() && (this.isOwner() || this.isAdmin());
  });
  protected readonly canCancel = computed(() => this.rental()?.stato === 'PRENOTATO' && (this.isOwner() || this.isAdmin()));
  protected readonly canStart = computed(() => this.isAdmin() && this.rental()?.stato === 'PRENOTATO');
  protected readonly startTooEarly = computed(() => {
    const r = this.rental();
    return !!r && this.today < r.dataRitiro;
  });
  protected readonly canFinish = computed(() => this.isAdmin() && this.rental()?.stato === 'IN_CORSO');

  ngOnInit() {
    this.profile.ready$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load(true));
  }

  protected load(initial = false) {
    this.noleggiApi
      .findById(Number(this.id()), true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.rental.set(r);
          this.loading.set(false);
          if (initial && this.pay() && this.canPay()) this.payOpen.set(true);
        },
        error: () => {
          this.notFound.set(true);
          this.loading.set(false);
        },
      });
  }

  // ---------- pagamento ----------
  protected submitPayment() {
    const r = this.rental();
    if (!r) return;
    this.busy.set(true);
    this.pagamentiApi.create({ idNoleggio: r.id, metodo: this.method() }).subscribe({
      next: (p) => {
        this.busy.set(false);
        this.payOpen.set(false);
        if (p.stato === 'COMPLETATO') this.toast.success('Pagamento completato. La fattura è disponibile.');
        else this.toast.info('Pagamento registrato: sarà confermato a incasso avvenuto.');
        this.load();
      },
      error: () => this.busy.set(false),
    });
  }

  protected confirmPayment(p: Pagamento) {
    this.busy.set(true);
    this.pagamentiApi.conferma(p.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success('Incasso confermato');
        this.load();
      },
      error: () => this.busy.set(false),
    });
  }

  // ---------- ciclo di vita ----------
  protected async cancel() {
    const r = this.rental();
    if (!r) return;
    const paid = r.pagamenti.some((p) => p.stato === 'COMPLETATO');
    const ok = await this.confirm.ask({
      title: 'Annullare la prenotazione?',
      message: paid
        ? 'Il pagamento già effettuato risulterà rimborsato. L\'operazione non si può annullare.'
        : 'L\'operazione non si può annullare.',
      confirmLabel: 'Annulla prenotazione',
      cancelLabel: 'Indietro',
      danger: true,
    });
    if (ok) this.runAction(this.noleggiApi.annulla(r.id), 'Prenotazione annullata');
  }

  protected start() {
    const r = this.rental();
    if (r) this.runAction(this.noleggiApi.avvia(r.id), 'Veicolo consegnato: noleggio in corso');
  }

  protected finish() {
    const r = this.rental();
    if (!r || this.kmFinali.invalid) {
      this.kmFinali.markAsTouched();
      return;
    }
    this.finishOpen.set(false);
    this.runAction(this.noleggiApi.concludi(r.id, this.kmFinali.value!), 'Veicolo riconsegnato: noleggio concluso');
  }

  private runAction(request$: ReturnType<NoleggiService['annulla']>, successMessage: string) {
    this.busy.set(true);
    request$.subscribe({
      next: (updated) => {
        this.rental.set(updated);
        this.busy.set(false);
        this.toast.success(successMessage);
      },
      error: () => this.busy.set(false),
    });
  }
}
