import { Component, inject } from '@angular/core';
import { ToastService } from '../core/ui/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.kind" role="status">
          <span class="msg">{{ t.message }}</span>
          <button type="button" aria-label="Chiudi notifica" (click)="toast.dismiss(t.id)">×</button>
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
    }
    .toasts { position: fixed; right: 1rem; bottom: 1rem; z-index: 2000; display: flex; flex-direction: column; gap: 0.5rem; width: min(380px, calc(100vw - 2rem)); }
    .toast {
      display: flex; gap: 0.75rem; align-items: flex-start; padding: 0.75rem 1rem; border-radius: var(--radius-sm);
      background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--info);
      box-shadow: var(--shadow); animation: in 0.18s ease-out;
    }
    .toast.success { border-left-color: var(--ok); }
    .toast.error { border-left-color: var(--danger); }
    .toast.warning { border-left-color: var(--warn); }
    .msg { flex: 1; font-size: 0.92rem; }
    button { border: 0; background: transparent; color: var(--muted); font-size: 1.2rem; line-height: 1; cursor: pointer; }
    @keyframes in { from { opacity: 0; transform: translateY(8px); } }
  `,
})
export class ToastsComponent {
  protected readonly toast = inject(ToastService);
}
