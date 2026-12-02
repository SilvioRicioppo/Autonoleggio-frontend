import { Component, inject } from '@angular/core';
import { ConfirmService } from '../core/ui/confirm.service';
import { ModalComponent } from './modal.component';

/** Va inserito UNA volta nella shell dell'app: mostra i dialog richiesti con ConfirmService.ask(). */
@Component({
  selector: 'app-confirm-host',
  imports: [ModalComponent],
  template: `
    @if (confirm.pending(); as c) {
      <app-modal [title]="c.title" (closed)="confirm.answer(false)">
        <p>{{ c.message }}</p>
        <ng-container modal-actions>
          <button type="button" class="btn secondary" (click)="confirm.answer(false)">
            {{ c.cancelLabel ?? 'Annulla' }}
          </button>
          <button type="button" class="btn" [class.danger]="c.danger" (click)="confirm.answer(true)">
            {{ c.confirmLabel ?? 'Conferma' }}
          </button>
        </ng-container>
      </app-modal>
    }
  `,
})
export class ConfirmHostComponent {
  protected readonly confirm = inject(ConfirmService);
}
