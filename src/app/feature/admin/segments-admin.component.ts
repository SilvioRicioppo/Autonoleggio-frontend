import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SegmentiService } from '../../core/api/segmenti.service';
import { Segmento } from '../../core/models/api.models';
import { ConfirmService } from '../../core/ui/confirm.service';
import { ToastService } from '../../core/ui/toast.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { ModalComponent } from '../../shared/modal.component';

@Component({
  selector: 'app-segments-admin',
  imports: [CurrencyPipe, ReactiveFormsModule, LoaderComponent, EmptyStateComponent, ModalComponent],
  template: `
    <div class="page-header">
      <div><h1>Categorie e tariffe</h1><p>La tariffa giornaliera del segmento determina l'importo dei nuovi noleggi.</p></div>
      <button type="button" class="btn" (click)="openForm(null)">+ Nuova categoria</button>
    </div>

    <div class="card tight">
      @if (loading()) {
        <app-loader />
      } @else if (segments().length === 0) {
        <app-empty-state icon="💶" title="Nessuna categoria" text="Crea la prima categoria di veicoli." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Nome</th><th class="right">Tariffa giornaliera</th><th></th></tr></thead>
            <tbody>
              @for (s of segments(); track s.id) {
                <tr>
                  <td><strong>{{ s.nome }}</strong></td>
                  <td class="right">{{ s.tariffa | currency: 'EUR' }}</td>
                  <td class="actions">
                    <button type="button" class="btn secondary sm" (click)="openForm(s)">Modifica</button>
                    <button type="button" class="btn danger-outline sm" (click)="remove(s)">Elimina</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (formOpen()) {
      <app-modal [title]="editingId() ? 'Modifica categoria' : 'Nuova categoria'" (closed)="formOpen.set(false)">
        <form id="seg-form" class="form-grid" [formGroup]="form" (ngSubmit)="submit()">
          <div class="field full">
            <label for="s-nome">Nome</label>
            <input id="s-nome" type="text" formControlName="nome" maxlength="50" />
            @if (form.controls.nome.touched && form.controls.nome.errors) { <span class="error">Obbligatorio.</span> }
          </div>
          <div class="field full">
            <label for="s-tar">Tariffa giornaliera (€)</label>
            <input id="s-tar" type="number" step="0.01" min="0.01" formControlName="tariffa" />
            @if (form.controls.tariffa.touched && form.controls.tariffa.errors) { <span class="error">Deve essere maggiore di zero.</span> }
            <span class="hint">Le modifiche valgono per le prenotazioni future.</span>
          </div>
        </form>
        <ng-container modal-actions>
          <button type="button" class="btn secondary" (click)="formOpen.set(false)">Annulla</button>
          <button type="submit" form="seg-form" class="btn" [disabled]="saving()">Salva</button>
        </ng-container>
      </app-modal>
    }
  `,
})
export class SegmentsAdminComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(SegmentiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly segments = signal<Segmento[]>([]);
  protected readonly loading = signal(true);
  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(50)]],
    tariffa: [0, [Validators.required, Validators.min(0.01)]],
  });

  ngOnInit() { this.reload(); }

  private reload() {
    this.api
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.segments.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openForm(s: Segmento | null) {
    this.editingId.set(s?.id ?? null);
    this.form.reset({ nome: s?.nome ?? '', tariffa: s?.tariffa ?? 0 });
    this.formOpen.set(true);
  }

  protected submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const dto = this.form.getRawValue();
    const id = this.editingId();
    this.saving.set(true);
    (id ? this.api.update(id, dto) : this.api.create(dto)).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Categoria aggiornata' : 'Categoria creata');
        this.reload();
      },
      error: () => this.saving.set(false),
    });
  }

  protected async remove(s: Segmento) {
    const ok = await this.confirm.ask({
      title: 'Eliminare la categoria?',
      message: `La categoria "${s.nome}" verrà eliminata. Se ci sono veicoli associati l'operazione sarà rifiutata.`,
      confirmLabel: 'Elimina',
      danger: true,
    });
    if (!ok) return;
    this.api.delete(s.id).subscribe(() => {
      this.toast.success('Categoria eliminata');
      this.reload();
    });
  }
}
