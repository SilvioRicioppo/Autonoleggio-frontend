import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { FattureService } from '../../core/api/fatture.service';
import { NoleggiService } from '../../core/api/noleggi.service';
import { PagamentiService } from '../../core/api/pagamenti.service';
import { Fattura, METODO_PAGAMENTO_META, Noleggio, Pagamento } from '../../core/models/api.models';
import { ProfileService } from '../../core/state/profile.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';

interface InvoiceView {
  fattura: Fattura;
  pagamento: Pagamento;
  noleggio: Noleggio;
}

/** Fattura stampabile (Ctrl+P / "Stampa" → salva come PDF dal browser). */
@Component({
  selector: 'app-invoice',
  imports: [CurrencyPipe, DatePipe, RouterLink, LoaderComponent, EmptyStateComponent],
  template: `
    <div class="container page">
      @if (loading()) {
        <app-loader />
      } @else if (!view()) {
        <app-empty-state icon="🧾" title="Fattura non trovata" text="La fattura non esiste oppure non hai i permessi per vederla.">
          <a class="btn" routerLink="/noleggi">I miei noleggi</a>
        </app-empty-state>
      } @else {
        @let v = view()!;
        <div class="row between no-print toolbar">
          <a [routerLink]="['/noleggi', v.noleggio.id]">← Torna al noleggio</a>
          <button type="button" class="btn" (click)="print()">Stampa / salva PDF</button>
        </div>

        <article class="card invoice">
          <header>
            <div>
              <div class="brand">🚗 Autonoleggio</div>
              <div class="muted small">Ricevuta di pagamento</div>
            </div>
            <div class="right">
              <h1>Fattura {{ v.fattura.numero }}</h1>
              <div class="muted small">Pagamento n° {{ v.pagamento.id }}</div>
            </div>
          </header>

          <dl class="kv meta">
            <dt>Cliente</dt><dd>{{ v.noleggio.nomeUtente }}</dd>
            <dt>Noleggio</dt><dd>n° {{ v.noleggio.id }} — {{ v.noleggio.descrizioneVeicolo }}</dd>
            <dt>Periodo</dt>
            <dd>{{ v.noleggio.dataRitiro | date: 'dd/MM/yyyy' }} → {{ v.noleggio.dataConsegna | date: 'dd/MM/yyyy' }}</dd>
            <dt>Metodo</dt><dd>{{ metodi[v.pagamento.metodo].label }}</dd>
          </dl>

          <table class="table">
            <thead><tr><th>Descrizione</th><th class="right">Importo</th></tr></thead>
            <tbody>
              <tr>
                <td>{{ v.fattura.descrizione || 'Noleggio ' + v.noleggio.descrizioneVeicolo }}</td>
                <td class="right">{{ v.fattura.importoPagamento | currency: 'EUR' }}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr><td class="right"><strong>Totale pagato</strong></td><td class="right total">{{ v.fattura.importoPagamento | currency: 'EUR' }}</td></tr>
            </tfoot>
          </table>
        </article>
      }
    </div>
  `,
  styles: `
    :root {
      --border: #e5e7eb;
    }
    .toolbar { margin-bottom: 1rem; }
    .invoice { max-width: 780px; margin-inline: auto; padding: 2rem; }
    header { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.5rem; }
    .brand { font-weight: 800; font-size: 1.2rem; }
    h1 { font-size: 1.4rem; margin: 0; }
    .meta { margin-bottom: 1.5rem; }
    tfoot td { border-top: 2px solid var(--border); border-bottom: 0; }
    .total { font-size: 1.3rem; font-weight: 700; }
  `,
})
export class InvoiceComponent implements OnInit {
  private readonly fattureApi = inject(FattureService);
  private readonly pagamentiApi = inject(PagamentiService);
  private readonly noleggiApi = inject(NoleggiService);
  private readonly profile = inject(ProfileService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input.required<string>();
  protected readonly view = signal<InvoiceView | null>(null);
  protected readonly loading = signal(true);
  protected readonly metodi = METODO_PAGAMENTO_META;

  ngOnInit() {
    this.profile.ready$
      .pipe(
        switchMap(() => this.fattureApi.findById(Number(this.id()))),
        switchMap((fattura) =>
          this.pagamentiApi.findById(fattura.idPagamento).pipe(
            switchMap((pagamento) =>
              this.noleggiApi.findById(pagamento.idNoleggio).pipe(map((noleggio) => ({ fattura, pagamento, noleggio }))),
            ),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (v) => {
          this.view.set(v);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected print() { window.print(); }
}
