import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loader',
  template: `<div class="loader" role="status"><span class="spin"></span>{{ label() }}</div>`,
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
    .loader { display: flex; align-items: center; justify-content: center; gap: 0.75rem; padding: 3rem 1rem; color: var(--muted); }
    .spin { width: 1.2rem; height: 1.2rem; border-radius: 50%; border: 2px solid var(--border); border-top-color: var(--brand); animation: r 0.7s linear infinite; }
    @keyframes r { to { transform: rotate(360deg); } }
  `,
})
export class LoaderComponent {
  readonly label = input('Caricamento…');
}
