import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { NoleggiService } from '../../core/api/noleggi.service';
import { NoleggioSummary, STATI_NOLEGGIO, STATO_NOLEGGIO_META, StatoNoleggio } from '../../core/models/api.models';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-rentals-admin',
  imports: [CurrencyPipe, DatePipe, RouterLink, LoaderComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div><h1>Noleggi</h1><p>Consegne, riconsegne e incassi.</p></div>
    </div>

    <div class="row toolbar">
      <div class="chips">
        <button type="button" class="chip" [class.active]="stato() === null" (click)="setStato(null)">Tutti</button>
        @for (s of stati; track s) {
          <button type="button" class="chip" [class.active]="stato() === s" (click)="setStato(s)">{{ meta[s].label }}</button>
        }
      </div>
      <input type="search" class="search" placeholder="Cerca per veicolo…" aria-label="Cerca per veicolo"
             [value]="query()" (input)="query.set($any($event.target).value)" />
    </div>

    <div class="card tight">
      @if (loading()) {
        <app-loader />
      } @else if (visible().length === 0) {
        <app-empty-state icon="🧾" title="Nessun noleggio" text="Nessun risultato per i filtri selezionati." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>N°</th><th>Veicolo</th><th>Ritiro</th><th>Consegna</th><th class="right">Importo</th><th>Stato</th><th></th></tr></thead>
            <tbody>
              @for (r of visible(); track r.id) {
                <tr>
                  <td>#{{ r.id }}</td>
                  <td><strong>{{ r.descrizioneVeicolo }}</strong></td>
                  <td class="nowrap">{{ r.dataRitiro | date: 'dd/MM/yyyy' }}</td>
                  <td class="nowrap">{{ r.dataConsegna | date: 'dd/MM/yyyy' }}</td>
                  <td class="right">{{ r.importo | currency: 'EUR' }}</td>
                  <td><app-status-badge [stato]="r.stato" /></td>
                  <td class="actions"><a class="btn secondary sm" [routerLink]="['/noleggi', r.id]">Gestisci</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: `
    .toolbar { justify-content: space-between; margin-bottom: 1rem; }
    .search { max-width: 260px; }
  `,
})
export class RentalsAdminComponent implements OnInit {
  private readonly api = inject(NoleggiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly stati = STATI_NOLEGGIO;
  protected readonly meta = STATO_NOLEGGIO_META;

  protected readonly stato = signal<StatoNoleggio | null>(null);
  protected readonly query = signal('');
  protected readonly rentals = signal<NoleggioSummary[]>([]);
  protected readonly loading = signal(true);

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.rentals().filter((r) => r.descrizioneVeicolo.toLowerCase().includes(q)) : this.rentals();
  });

  private sub?: Subscription;

  ngOnInit() { this.load(); }

  protected setStato(s: StatoNoleggio | null) {
    this.stato.set(s);
    this.load();
  }

  private load() {
    this.loading.set(true);
    this.sub?.unsubscribe();
    this.sub = this.api
      .findAll(this.stato())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.rentals.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
