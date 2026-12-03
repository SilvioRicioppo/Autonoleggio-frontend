import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { NoleggiService } from '../../core/api/noleggi.service';
import { NoleggioSummary } from '../../core/models/api.models';
import { ProfileService } from '../../core/state/profile.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

type Filtro = 'tutti' | 'attivi' | 'storico';

@Component({
  selector: 'app-my-rentals',
  imports: [RouterLink, CurrencyPipe, DatePipe, LoaderComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <div class="container page">
      <div class="page-header">
        <div>
          <h1>I miei noleggi</h1>
          <p>Prenotazioni in corso e storico.</p>
        </div>
        <a class="btn" routerLink="/veicoli">Nuova prenotazione</a>
      </div>

      @if (loading()) {
        <app-loader />
      } @else if (failed()) {
        <div class="alert danger">Impossibile caricare i noleggi. Riprova più tardi.</div>
      } @else if (rentals().length === 0) {
        <app-empty-state icon="🚘" title="Non hai ancora noleggi" text="Scegli un veicolo dal catalogo e prenota il tuo primo viaggio.">
          <a class="btn" routerLink="/veicoli">Sfoglia i veicoli</a>
        </app-empty-state>
      } @else {
        <div class="chips filters">
          @for (f of filtri; track f.key) {
            <button type="button" class="chip" [class.active]="filtro() === f.key" (click)="filtro.set(f.key)">
              {{ f.label }} ({{ counts()[f.key] }})
            </button>
          }
        </div>

        <div class="stack">
          @for (r of visible(); track r.id) {
            <a class="card rental" [routerLink]="['/noleggi', r.id]">
              <div class="main">
                <strong>{{ r.descrizioneVeicolo }}</strong>
                <span class="muted small">
                  {{ r.dataRitiro | date: 'd MMM y' }} → {{ r.dataConsegna | date: 'd MMM y' }}
                </span>
              </div>
              <div class="side">
                <app-status-badge [stato]="r.stato" />
                <strong>{{ r.importo | currency: 'EUR' }}</strong>
              </div>
            </a>
          } @empty {
            <p class="muted">Nessun noleggio in questa categoria.</p>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :root {
      --hue: 200;       /* Numero puro per la tonalità */
      --art-l1: 85%;    /* Percentuale esplicita per la luminosità */
      --art-l2: 45%;    /* Percentuale esplicita per la luminosità */
      --brand: #4f46e5; /* Colore brand principale  */
      --radius-sm: 6px;
      --surface: #ffffff;
      --border: #e5e7eb;
      --info: var(--brand);
      --ok: #16a34a;
      --danger: #dc2626;
      --warn: #d97706;
      --muted: #6b7280;
      --shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
      --radius: 10px;
      --text: #111827;
    }
    .filters { margin-bottom: 1rem; }
    .rental { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; color: inherit; text-decoration: none; padding: 1rem 1.25rem; }
    .rental:hover { border-color: var(--brand); text-decoration: none; }
    .main { display: flex; flex-direction: column; gap: 0.15rem; }
    .side { display: flex; align-items: center; gap: 1rem; }
  `,
})
export class MyRentalsComponent implements OnInit {
  private readonly api = inject(NoleggiService);
  private readonly profile = inject(ProfileService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filtri: { key: Filtro; label: string }[] = [
    { key: 'tutti', label: 'Tutti' },
    { key: 'attivi', label: 'Attivi' },
    { key: 'storico', label: 'Storico' },
  ];

  protected readonly rentals = signal<NoleggioSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly filtro = signal<Filtro>('tutti');

  private static readonly attivo = (r: NoleggioSummary) => r.stato === 'PRENOTATO' || r.stato === 'IN_CORSO';

  protected readonly counts = computed(() => {
    const all = this.rentals();
    const attivi = all.filter(MyRentalsComponent.attivo).length;
    return { tutti: all.length, attivi, storico: all.length - attivi };
  });

  protected readonly visible = computed(() => {
    const all = this.rentals();
    switch (this.filtro()) {
      case 'attivi': return all.filter(MyRentalsComponent.attivo);
      case 'storico': return all.filter((r) => !MyRentalsComponent.attivo(r));
      default: return all;
    }
  });

  ngOnInit() {
    this.profile.ready$
      .pipe(
        switchMap(() => this.api.miei()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (list) => {
          this.rentals.set(list);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }
}
