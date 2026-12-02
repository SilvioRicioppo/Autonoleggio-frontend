import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';

/**
 * Modal basata sull'elemento nativo <dialog>: focus trap, ESC e backdrop gratis.
 * Si apre quando viene creata (usala dentro un @if) e comunica la chiusura con (closed).
 *
 * <app-modal title="Titolo" (closed)="open.set(false)"> ...corpo... <div modal-actions>...</div> </app-modal>
 */
@Component({
  selector: 'app-modal',
  template: `
    <dialog #dlg class="modal" [class.wide]="wide()" (cancel)="onCancel($event)" (click)="onBackdrop($event)">
      <div class="panel" role="document">
        <header>
          <h2>{{ title() }}</h2>
          <button type="button" class="icon-btn" aria-label="Chiudi" (click)="closed.emit()">×</button>
        </header>
        <div class="body"><ng-content /></div>
        <footer><ng-content select="[modal-actions]" /></footer>
      </div>
    </dialog>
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
    dialog.modal {
      border: 0; padding: 0; background: transparent; width: min(520px, calc(100vw - 2rem));
      max-height: calc(100vh - 2rem); color: var(--text); overflow: visible;
    }
    dialog.modal.wide { width: min(780px, calc(100vw - 2rem)); }
    dialog.modal::backdrop { background: rgb(8 12 18 / 0.55); backdrop-filter: blur(2px); }
    .panel {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      box-shadow: 0 20px 60px rgb(0 0 0 / 0.35); display: flex; flex-direction: column;
      max-height: calc(100vh - 2rem);
    }
    header { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--border); }
    header h2 { margin: 0; font-size: 1.1rem; }
    .body { padding: 1.25rem; overflow-y: auto; }
    footer:not(:empty) { padding: 0.9rem 1.25rem; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 0.6rem; flex-wrap: wrap; }
  `,
})
export class ModalComponent {
  readonly title = input.required<string>();
  readonly wide = input(false);
  readonly closed = output<void>();

  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    afterNextRender(() => this.dlg().nativeElement.showModal());
  }

  onCancel(e: Event) {
    e.preventDefault(); // gestiamo noi la chiusura, così il genitore resta la fonte di verità
    this.closed.emit();
  }

  onBackdrop(e: MouseEvent) {
    if (e.target === this.dlg().nativeElement) this.closed.emit();
  }
}
