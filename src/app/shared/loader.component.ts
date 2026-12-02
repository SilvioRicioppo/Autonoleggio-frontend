import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loader',
  template: `<div class="loader" role="status"><span class="spin"></span>{{ label() }}</div>`,
  styles: `
    .loader { display: flex; align-items: center; justify-content: center; gap: 0.75rem; padding: 3rem 1rem; color: var(--muted); }
    .spin { width: 1.2rem; height: 1.2rem; border-radius: 50%; border: 2px solid var(--border); border-top-color: var(--brand); animation: r 0.7s linear infinite; }
    @keyframes r { to { transform: rotate(360deg); } }
  `,
})
export class LoaderComponent {
  readonly label = input('Caricamento…');
}
