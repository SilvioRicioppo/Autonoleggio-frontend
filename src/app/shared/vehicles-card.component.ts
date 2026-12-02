import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VeicoloSummary } from '../core/models/api.models';

/** Card del catalogo. Il backend non ha foto: usiamo un'illustrazione colorata in base al modello. */
@Component({
  selector: 'app-vehicle-card',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <a class="card tight vcard" [routerLink]="['/veicoli', vehicle().id]" [queryParams]="queryParams()">
      <div class="art" [style.--hue]="hue()">
        <svg viewBox="0 0 120 56" aria-hidden="true">
          <path d="M8 38c0-5 3-8 8-9l12-12c2-2 5-3 8-3h34c4 0 7 1 10 4l11 11h6c5 0 7 3 7 8v6c0 2-2 4-4 4h-6a10 10 0 0 0-20 0H48a10 10 0 0 0-20 0h-8c-6 0-12-4-12-8z"
            fill="currentColor" opacity=".9" />
          <circle cx="38" cy="44" r="7" fill="var(--surface)" /><circle cx="90" cy="44" r="7" fill="var(--surface)" />
          <path d="M34 28l8-8h20v8zM68 28V20h8l8 8z" fill="var(--surface)" opacity=".55" />
        </svg>
        @if (!vehicle().disponibile) { <span class="badge danger tag">Non disponibile</span> }
      </div>
      <div class="info">
        <div class="seg">{{ vehicle().nomeSegmento }}</div>
        <h3>{{ vehicle().marca }} {{ vehicle().modello }}</h3>
        <div class="muted small">📍 {{ vehicle().cittaFiliale }}</div>
        <div class="price">
          <strong>{{ vehicle().tariffaGiornaliera | currency: 'EUR' : 'symbol' : '1.0-2' }}</strong>
          <span class="muted small"> / giorno</span>
        </div>
      </div>
    </a>
  `,

  styles: `

    :root {
      --hue: 200;       /* Numero puro per la tonalità */
      --art-l1: 85%;    /* Percentuale esplicita per la luminosità */
      --art-l2: 45%;    /* Percentuale esplicita per la luminosità */
      --brand: #4f46e5; /* Colore brand principale  */
    }
    .vcard { display: block; color: inherit; text-decoration: none; transition: transform 0.12s, box-shadow 0.12s; }
    .vcard:hover { transform: translateY(-2px); text-decoration: none; }
    .art {
      position: relative; height: 130px; display: grid; place-items: center; color: hsl(var(--hue) 45% 38%);
      background: linear-gradient(135deg, hsl(var(--hue) 55% var(--art-l1)), hsl(calc(var(--hue) + 35) 55% var(--art-l2)));
    }
    .art svg { width: 62%; }
    .tag { position: absolute; top: 0.6rem; right: 0.6rem; }
    .info { padding: 1rem 1.1rem 1.1rem; }
    .seg { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--brand); font-weight: 700; }
    h3 { margin: 0.1rem 0 0.25rem; }
    .price { margin-top: 0.6rem; }
    .price strong { font-size: 1.2rem; }
  `,
})
export class VehicleCardComponent {
  readonly vehicle = input.required<VeicoloSummary>();
  /** Date cercate: vengono portate nel dettaglio per precompilare la prenotazione. */
  readonly dataInizio = input<string | null>(null);
  readonly dataFine = input<string | null>(null);

  protected readonly queryParams = computed(() =>
    this.dataInizio() && this.dataFine() ? { dataInizio: this.dataInizio(), dataFine: this.dataFine() } : {},
  );

  protected readonly hue = computed(() => {
    const s = this.vehicle().marca + this.vehicle().modello;
    let h = 0;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  });
}
