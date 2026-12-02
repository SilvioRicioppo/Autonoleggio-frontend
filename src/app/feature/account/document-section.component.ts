import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DocumentiService } from '../../core/api/documenti.service';
import {
  Documento,
  TIPI_DOCUMENTO,
  TIPO_DOCUMENTO_LABEL,
  TipoDocumento,
} from '../../core/models/api.models';
import { ProfileService } from '../../core/state/profile.service';
import { ConfirmService } from '../../core/ui/confirm.service';
import { ToastService } from '../../core/ui/toast.service';
import { addDaysIso, todayIso } from '../../core/dates';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ModalComponent } from '../../shared/modal.component';

/** Elenco e gestione dei documenti dell'utente loggato (patente, carta d'identità, passaporto). */
@Component({
  selector: 'app-documents-section',
  imports: [DatePipe, ReactiveFormsModule, ModalComponent, EmptyStateComponent],
  template: `
    <section class="card">
      <div class="row between head">
        <h2>Documenti</h2>
        <button type="button" class="btn sm" (click)="openForm(null)">+ Aggiungi</button>
      </div>

      @if (state.documents().length === 0) {
        <app-empty-state icon="🪪" title="Nessun documento" text="Aggiungi la tua patente per poter prenotare." />
      } @else {
        <ul class="docs">
          @for (d of state.documents(); track d.id) {
            <li>
              <div class="grow">
                <strong>{{ labels[d.tipo] }}</strong>
                <div class="muted small mono">N° {{ d.numero }}</div>
                <div class="small">
                  Scadenza {{ d.scadenza | date: 'dd/MM/yyyy' }}
                  @if (d.scaduto) { <span class="badge danger">Scaduto</span> }
                  @else { <span class="badge ok">Valido</span> }
                </div>
              </div>
              <div class="row">
                <button type="button" class="btn secondary sm" (click)="openForm(d)">Modifica</button>
                <button type="button" class="btn danger-outline sm" (click)="remove(d)">Elimina</button>
              </div>
            </li>
          }
        </ul>
      }
    </section>

    @if (formOpen()) {
      <app-modal [title]="editing() ? 'Modifica documento' : 'Nuovo documento'" (closed)="formOpen.set(false)">
        <form id="doc-form" [formGroup]="form" (ngSubmit)="submit()" class="form-grid">
          <div class="field full">
            <label for="d-tipo">Tipo</label>
            <select id="d-tipo" formControlName="tipo">
              @for (t of tipi; track t) { <option [value]="t">{{ labels[t] }}</option> }
            </select>
          </div>
          <div class="field">
            <label for="d-num">Numero</label>
            <input id="d-num" type="text" formControlName="numero" autocomplete="off" class="mono" />
            @if (form.controls.numero.touched && form.controls.numero.errors) {
              <span class="error">Il numero è obbligatorio.</span>
            }
          </div>
          <div class="field">
            <label for="d-scad">Scadenza</label>
            <input id="d-scad" type="date" formControlName="scadenza" [min]="tomorrow" />
            @if (form.controls.scadenza.touched && form.controls.scadenza.errors) {
              <span class="error">Inserisci una data futura.</span>
            }
          </div>
        </form>
        <ng-container modal-actions>
          <button type="button" class="btn secondary" (click)="formOpen.set(false)">Annulla</button>
          <button type="submit" form="doc-form" class="btn" [disabled]="saving()">Salva</button>
        </ng-container>
      </app-modal>
    }
  `,
  styles: `
    .head { margin-bottom: 0.5rem; }
    .head h2 { margin: 0; }
    .docs { list-style: none; margin: 0; padding: 0; }
    .docs li { display: flex; gap: 1rem; align-items: center; justify-content: space-between; flex-wrap: wrap; padding: 0.85rem 0; border-bottom: 1px solid var(--border); }
    .docs li:last-child { border-bottom: 0; }
    .grow { flex: 1; min-width: 180px; }
  `,
})
export class DocumentsSectionComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(DocumentiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly state = inject(ProfileService);

  protected readonly tipi = TIPI_DOCUMENTO;
  protected readonly labels = TIPO_DOCUMENTO_LABEL;
  /** Il backend richiede una scadenza futura (@Future). */
  protected readonly tomorrow = addDaysIso(todayIso(), 1);

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Documento | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    tipo: ['PATENTE' as TipoDocumento, Validators.required],
    numero: ['', [Validators.required, Validators.maxLength(50)]],
    scadenza: ['', Validators.required],
  });

  protected openForm(doc: Documento | null) {
    this.editing.set(doc);
    this.form.reset({
      tipo: doc?.tipo ?? 'PATENTE',
      numero: doc?.numero ?? '',
      scadenza: doc?.scadenza ?? '',
    });
    this.formOpen.set(true);
  }

  protected submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const dto = this.form.getRawValue();
    const doc = this.editing();
    const request$ = doc ? this.api.update(doc.id, dto) : this.api.create(dto);

    this.saving.set(true);
    request$.subscribe({
      next: (saved) => {
        this.state.setDocuments(
          doc
            ? this.state.documents().map((d) => (d.id === saved.id ? saved : d))
            : [...this.state.documents(), saved],
        );
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(doc ? 'Documento aggiornato' : 'Documento aggiunto');
      },
      error: () => this.saving.set(false),
    });
  }

  protected async remove(doc: Documento) {
    const ok = await this.confirm.ask({
      title: 'Eliminare il documento?',
      message: `${this.labels[doc.tipo]} n° ${doc.numero} verrà rimosso dal tuo profilo.`,
      confirmLabel: 'Elimina',
      danger: true,
    });
    if (!ok) return;
    this.api.delete(doc.id).subscribe(() => {
      this.state.setDocuments(this.state.documents().filter((d) => d.id !== doc.id));
      this.toast.success('Documento eliminato');
    });
  }
}
