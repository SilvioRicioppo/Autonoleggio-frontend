import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="container admin">
      <nav class="side" aria-label="Amministrazione">
        <div class="title">Amministrazione</div>
        @for (l of links; track l.path) {
          <a [routerLink]="l.path" routerLinkActive="active"><span aria-hidden="true">{{ l.icon }}</span> {{ l.label }}</a>
        }
      </nav>
      <section class="content"><router-outlet /></section>
    </div>
  `,
  styles: `
    :root {
      --hue: 200;       /* Numero puro per la tonalità */
      --art-l1: 85%;    /* Percentuale esplicita per la luminosità */
      --art-l2: 45%;    /* Percentuale esplicita per la luminosità */
      --brand: #4f46e5; /* Colore brand principale  */
      --brand-soft: color-mix(in srgb, var(--brand) 12%, transparent);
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
    .admin { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 1.5rem; padding: 1.75rem 0 3rem; align-items: start; }
    .side { position: sticky; top: 76px; display: flex; flex-direction: column; gap: 0.2rem; }
    .title { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 700; padding: 0 0.8rem 0.4rem; }
    .side a { display: flex; gap: 0.6rem; padding: 0.55rem 0.8rem; border-radius: 8px; color: var(--text); font-weight: 600; }
    .side a:hover { background: var(--surface-2); text-decoration: none; }
    .side a.active { background: var(--brand-soft); color: var(--brand); }
    @media (max-width: 860px) {
      .admin { grid-template-columns: 1fr; gap: 1rem; }
      .side { position: static; flex-direction: row; overflow-x: auto; padding-bottom: 0.25rem; }
      .title { display: none; }
      .side a { white-space: nowrap; }
    }
  `,
})
export class AdminLayoutComponent {
  protected readonly links = [
    { path: 'dashboard', label: 'Dashboard', icon: '📊' },
    { path: 'noleggi', label: 'Noleggi', icon: '🧾' },
    { path: 'veicoli', label: 'Flotta', icon: '🚗' },
    { path: 'filiali', label: 'Filiali', icon: '📍' },
    { path: 'segmenti', label: 'Categorie e tariffe', icon: '💶' },
    { path: 'utenti', label: 'Utenti', icon: '👥' },
  ];
}
