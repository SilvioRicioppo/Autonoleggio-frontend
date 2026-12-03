import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';
import { FilialiService } from '../../core/api/filiali.service';
import { SegmentiService } from '../../core/api/segmenti.service';
import { VeicoliService } from '../../core/api/veicoli.service';
import { Filiale, Segmento, VeicoloSummary } from '../../core/models/api.models';
import { isIso, todayIso } from '../../core/dates';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { VehicleCardComponent } from '../../shared/vehicles-card.component';

type Ordine = 'prezzo-asc' | 'prezzo-desc' | 'nome';

interface AppliedFilters {
  dataInizio: string | null;
  dataFine: string | null;
  idFiliale: number | null;
  idSegmento: number | null;
}

/** Date: o entrambe o nessuna; ritiro non nel passato; consegna non prima del ritiro. */
function periodValidator(group: AbstractControl): ValidationErrors | null {
  const inizio = group.get('dataInizio')?.value as string;
  const fine = group.get('dataFine')?.value as string;
  if (!inizio && !fine) return null;
  if (!inizio || !fine) return { periodIncomplete: true };
  if (inizio < todayIso()) return { periodPast: true };
  if (fine < inizio) return { periodOrder: true };
  return null;
}

@Component({
  selector: 'app-catalog',
  imports: [ReactiveFormsModule, DatePipe, VehicleCardComponent, LoaderComponent, EmptyStateComponent],
  templateUrl: './catalog.component.html',
  styleUrl: './catalog.component.scss',
})
export class CatalogComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly veicoliApi = inject(VeicoliService);
  private readonly filialiApi = inject(FilialiService);
  private readonly segmentiApi = inject(SegmentiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // Query param (es. tornando dal dettaglio o da un link condiviso)
  readonly dataInizio = input<string>();
  readonly dataFine = input<string>();
  readonly idFiliale = input<string>();
  readonly idSegmento = input<string>();

  protected readonly today = todayIso();

  protected readonly form = this.fb.group(
    { dataInizio: '', dataFine: '', idFiliale: '', idSegmento: '' },
    { validators: periodValidator },
  );

  protected readonly filiali = signal<Filiale[]>([]);
  protected readonly segmenti = signal<Segmento[]>([]);
  protected readonly vehicles = signal<VeicoloSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly applied = signal<AppliedFilters>({ dataInizio: null, dataFine: null, idFiliale: null, idSegmento: null });
  protected readonly ordine = signal<Ordine>('prezzo-asc');
  protected readonly soloDisponibili = signal(true);

  private sub?: Subscription;

  /** Con le date il server restituisce già solo i veicoli liberi; senza date filtriamo qui. */
  protected readonly results = computed(() => {
    const f = this.applied();
    const hasPeriod = !!(f.dataInizio && f.dataFine);
    let list = this.vehicles();

    if (!hasPeriod) {
      const citta = this.filiali().find((x) => x.id === f.idFiliale)?.citta;
      const segmento = this.segmenti().find((x) => x.id === f.idSegmento)?.nome;
      if (citta) list = list.filter((v) => v.cittaFiliale === citta);
      if (segmento) list = list.filter((v) => v.nomeSegmento === segmento);
      if (this.soloDisponibili()) list = list.filter((v) => v.disponibile);
    }

    const sorted = [...list];
    switch (this.ordine()) {
      case 'prezzo-asc': sorted.sort((a, b) => a.tariffaGiornaliera - b.tariffaGiornaliera); break;
      case 'prezzo-desc': sorted.sort((a, b) => b.tariffaGiornaliera - a.tariffaGiornaliera); break;
      case 'nome': sorted.sort((a, b) => `${a.marca} ${a.modello}`.localeCompare(`${b.marca} ${b.modello}`)); break;
    }
    return sorted;
  });

  protected readonly hasPeriod = computed(() => !!(this.applied().dataInizio && this.applied().dataFine));

  ngOnInit() {
    this.form.patchValue({
      dataInizio: isIso(this.dataInizio()) ? this.dataInizio()! : '',
      dataFine: isIso(this.dataFine()) ? this.dataFine()! : '',
      idFiliale: this.idFiliale() ?? '',
      idSegmento: this.idSegmento() ?? '',
    });

    forkJoin({ filiali: this.filialiApi.findAll(true), segmenti: this.segmentiApi.findAll() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ filiali, segmenti }) => {
          this.filiali.set(filiali);
          this.segmenti.set(segmenti);
        },
        error: () => {}, // i filtri restano vuoti, il catalogo funziona comunque
      });

    this.search();
  }

  protected search() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const filters: AppliedFilters = {
      dataInizio: v.dataInizio || null,
      dataFine: v.dataFine || null,
      idFiliale: v.idFiliale ? Number(v.idFiliale) : null,
      idSegmento: v.idSegmento ? Number(v.idSegmento) : null,
    };
    this.applied.set(filters);

    this.loading.set(true);
    this.failed.set(false);
    this.sub?.unsubscribe();

    const request$ =
      filters.dataInizio && filters.dataFine
        ? this.veicoliApi.findDisponibili({
          dataInizio: filters.dataInizio,
          dataFine: filters.dataFine,
          idFiliale: filters.idFiliale,
          idSegmento: filters.idSegmento,
        })
        : this.veicoliApi.findAll();

    this.sub = request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => {
        this.vehicles.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });

    void this.router.navigate([], {
      queryParams: {
        dataInizio: filters.dataInizio,
        dataFine: filters.dataFine,
        idFiliale: filters.idFiliale,
        idSegmento: filters.idSegmento,
      },
      replaceUrl: true,
    });
  }

  protected reset() {
    this.form.reset({ dataInizio: '', dataFine: '', idFiliale: '', idSegmento: '' });
    this.search();
  }

  protected setOrdine(value: string) { this.ordine.set(value as Ordine); }
}
