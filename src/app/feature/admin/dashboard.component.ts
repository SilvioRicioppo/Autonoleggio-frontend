import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { FilialiService } from '../../core/api/filiali.service';
import { NoleggiService } from '../../core/api/noleggi.service';
import { UtentiService } from '../../core/api/utenti.service';
import { VeicoliService } from '../../core/api/veicoli.service';
import {
  Filiale,
  NoleggioSummary,
  STATI_NOLEGGIO,
  STATO_NOLEGGIO_META,
  StatoNoleggio,
  UtenteSummary,
  VeicoloSummary,
} from '../../core/models/api.models';
import { todayIso } from '../../core/dates';
import { LoaderComponent } from '../../shared/loader.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DatePipe, RouterLink, LoaderComponent, StatusBadgeComponent],
  template: `
    <div class="page-header">
      <div><h1>Dashboard</h1><p>Panoramica dell'attività di oggi.</p></div>
    </div>

    @if (loading()) {
      <app-loader />
    } @else if (failed()) {
      <div class="alert danger">Impossibile caricare i dati della dashboard.</div>
    } @else {
      <div class="grid cols-4 kpis">
        <div class="card kpi"><span class="value">{{ rentals().length }}</span><span class="label">Noleggi totali</span></div>
        <div class="card kpi"><span class="value">{{ fleetAvailable() }} / {{ vehicles().length }}</span><span class="label">Veicoli disponibili</span></div>
        <div class="card kpi"><span class="value">{{ branches().length }}</span><span class="label">Filiali ({{ activeBranches() }} attive)</span></div>
        <div class="card kpi"><span class="value">{{ users().length }}</span><span class="label">Utenti registrati</span></div>
      </div>

      <div class="grid cols-2 block">
        <section class="card">
          <h2>Noleggi per stato</h2>
          <ul class="states">
            @for (s of stati; track s) {
              <li>
                <app-status-badge [stato]="s" />
                <div class="bar"><span [style.width.%]="percent(s)"></span></div>
                <strong>{{ countBy()[s] }}</strong>
              </li>
            }
          </ul>
          <p class="muted small">Valore dei noleggi attivi (prenotati + in corso): <strong>{{ activeValue() | currency: 'EUR' }}</strong></p>
        </section>

        <section class="card">
          <h2>Da gestire oggi</h2>
          <h3 class="sub">Consegne da effettuare ({{ toStart().length }})</h3>
          @for (r of toStart(); track r.id) {
            <a class="item" [routerLink]="['/noleggi', r.id]">
              <span>{{ r.descrizioneVeicolo }}</span><span class="muted small">ritiro {{ r.dataRitiro | date: 'd MMM' }}</span>
            </a>
          } @empty { <p class="muted small">Nessuna consegna in attesa.</p> }

          <h3 class="sub">Riconsegne attese ({{ toFinish().length }})</h3>
          @for (r of toFinish(); track r.id) {
            <a class="item" [routerLink]="['/noleggi', r.id]">
              <span>{{ r.descrizioneVeicolo }}</span><span class="muted small">scadenza {{ r.dataConsegna | date: 'd MMM' }}</span>
            </a>
          } @empty { <p class="muted small">Nessuna riconsegna in scadenza.</p> }
        </section>
      </div>
    }
  `,
  styles: `
    :root {
      --hue: 200;       /* Numero puro per la tonalità */
      --art-l1: 85%;    /* Percentuale esplicita per la luminosità */
      --art-l2: 45%;    /* Percentuale esplicita per la luminosità */
      --brand: #4f46e5; /* Colore brand principale  */
      --radius-sm: 6px;
      --surface: #ffffff;
      --surface-2: #f9fafb;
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
    .kpis { margin-bottom: 1rem; }
    .block { align-items: start; }
    .states { list-style: none; margin: 0 0 1rem; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
    .states li { display: grid; grid-template-columns: 100px 1fr 2rem; align-items: center; gap: 0.75rem; }
    .bar { height: 8px; background: var(--surface-2); border-radius: 99px; overflow: hidden; }
    .bar span { display: block; height: 100%; background: var(--brand); border-radius: 99px; }
    .sub { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin: 1rem 0 0.4rem; }
    .item { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 0.6rem; border-radius: 8px; color: inherit; }
    .item:hover { background: var(--surface-2); text-decoration: none; }
  `,
})
export class DashboardComponent implements OnInit {
  private readonly noleggiApi = inject(NoleggiService);
  private readonly veicoliApi = inject(VeicoliService);
  private readonly filialiApi = inject(FilialiService);
  private readonly utentiApi = inject(UtentiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly stati = STATI_NOLEGGIO;
  protected readonly statoMeta = STATO_NOLEGGIO_META;

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly rentals = signal<NoleggioSummary[]>([]);
  protected readonly vehicles = signal<VeicoloSummary[]>([]);
  protected readonly branches = signal<Filiale[]>([]);
  protected readonly users = signal<UtenteSummary[]>([]);

  protected readonly fleetAvailable = computed(() => this.vehicles().filter((v) => v.disponibile).length);
  protected readonly activeBranches = computed(() => this.branches().filter((b) => b.attiva).length);

  protected readonly countBy = computed(() => {
    const out = { PRENOTATO: 0, IN_CORSO: 0, CONCLUSO: 0, ANNULLATO: 0 };
    for (const r of this.rentals()) out[r.stato]++;
    return out;
  });
  protected readonly activeValue = computed(() =>
    this.rentals()
      .filter((r) => r.stato === 'PRENOTATO' || r.stato === 'IN_CORSO')
      .reduce((sum, r) => sum + r.importo, 0),
  );

  private readonly today = todayIso();
  protected readonly toStart = computed(() =>
    this.rentals().filter((r) => r.stato === 'PRENOTATO' && r.dataRitiro <= this.today),
  );
  protected readonly toFinish = computed(() =>
    this.rentals().filter((r) => r.stato === 'IN_CORSO' && r.dataConsegna <= this.today),
  );

  protected percent(stato: StatoNoleggio) {
    const total = this.rentals().length;
    return total ? (this.countBy()[stato] / total) * 100 : 0;
  }

  ngOnInit() {
    forkJoin({
      rentals: this.noleggiApi.findAll(),
      vehicles: this.veicoliApi.findAll(),
      branches: this.filialiApi.findAll(),
      users: this.utentiApi.findAll(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.rentals.set(d.rentals);
          this.vehicles.set(d.vehicles);
          this.branches.set(d.branches);
          this.users.set(d.users);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
        },
      });
  }
}
