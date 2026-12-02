import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FilialiService } from '../../core/api/filiali.service';
import { Filiale } from '../../core/models/api.models';
import { ConfirmService } from '../../core/ui/confirm.service';
import { ToastService } from '../../core/ui/toast.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { ModalComponent } from '../../shared/modal.component';

@Component({
  selector: 'app-branches-admin',
  imports: [ReactiveFormsModule, LoaderComponent, EmptyStateComponent, ModalComponent],
  template: `
    <div class="page-header">
      <div><h1>Filiali</h1><p>Sedi di ritiro e riconsegna.</p></div>
      <button type="button" class="btn" (click)="openForm(null)">+ Nuova filiale</button>
    </div>

    <div class="card tight">
      @if (loading()) {
        <app-loader />
      } @else if (branches().length === 0) {
        <app-empty-state icon="📍" title="Nessuna filiale" text="Crea la prima filiale." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Nome</th><th>Città</th><th>Indirizzo</th><th>Telefono</th><th class="right">Veicoli</th><th>Stato</th><th></th></tr></thead>
            <tbody>
              @for (b of branches(); track b.id) {
                <tr>
                  <td><strong>{{ b.nome }}</strong></td>
                  <td>{{ b.citta }}</td>
                  <td>{{ b.indirizzo }}</td>
                  <td class="nowrap">{{ b.telefono || '—' }}</td>
                  <td class="right">{{ b.numeroVeicoli }}</td>
                  <td>@if (b.attiva) { <span class="badge ok">Attiva</span> } @else { <span class="badge">Non attiva</span> }</td>
                  <td class="actions">
                    <button type="button" class="btn secondary sm" (click)="openForm(b)">Modifica</button>
                    <button type="button" class="btn danger-outline sm" (click)="remove(b)">Elimina</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (formOpen()) {
      <app-modal [title]="editingId() ? 'Modifica filiale' : 'Nuova filiale'" (closed)="formOpen.set(false)">
        <form id="br-form" class="form-grid" [formGroup]="form" (ngSubmit)="submit()">
          <div class="field full">
            <label for="b-nome">Nome</label>
            <input id="b-nome" type="text" formControlName="nome" maxlength="100" />
            @if (form.controls.nome.touched && form.controls.nome.errors) { <span class="error">Obbligatorio.</span> }
          </div>
          <div class="field">
            <label for="b-citta">Città</label>
            <input id="b-citta" type="text" formControlName="citta" maxlength="100" />
            @if (form.controls.citta.touched && form.controls.citta.errors) { <span class="error">Obbligatoria.</span> }
          </div>
          <div class="field">
            <label for="b-tel">Telefono</label>
            <input id="b-tel" type="tel" formControlName="telefono" maxlength="20" />
          </div>
          <div class="field full">
            <label for="b-ind">Indirizzo</label>
            <input id="b-ind" type="text" formControlName="indirizzo" maxlength="150" />
            @if (form.controls.indirizzo.touched && form.controls.indirizzo.errors) { <span class="error">Obbligatorio.</span> }
          </div>
          <label class="check full"><input type="checkbox" formControlName="attiva" /> Filiale attiva (prenotabile)</label>
        </form>
        <ng-container modal-actions>
          <button type="button" class="btn secondary" (click)="formOpen.set(false)">Annulla</button>
          <button type="submit" form="br-form" class="btn" [disabled]="saving()">Salva</button>
        </ng-container>
      </app-modal>
    }
  `,
})
export class BranchesAdminComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(FilialiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly branches = signal<Filiale[]>([]);
  protected readonly loading = signal(true);
  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    citta: ['', [Validators.required, Validators.maxLength(100)]],
    indirizzo: ['', [Validators.required, Validators.maxLength(150)]],
    telefono: ['', Validators.maxLength(20)],
    attiva: [true],
  });

  ngOnInit() { this.reload(); }

  private reload() {
    this.api
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.branches.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openForm(b: Filiale | null) {
    this.editingId.set(b?.id ?? null);
    this.form.reset({
      nome: b?.nome ?? '',
      citta: b?.citta ?? '',
      indirizzo: b?.indirizzo ?? '',
      telefono: b?.telefono ?? '',
      attiva: b?.attiva ?? true,
    });
    this.formOpen.set(true);
  }

  protected submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto = { ...v, telefono: v.telefono.trim() || null };
    const id = this.editingId();
    this.saving.set(true);
    (id ? this.api.update(id, dto) : this.api.create(dto)).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Filiale aggiornata' : 'Filiale creata');
        this.reload();
      },
      error: () => this.saving.set(false),
    });
  }

  protected async remove(b: Filiale) {
    const ok = await this.confirm.ask({
      title: 'Eliminare la filiale?',
      message: `${b.nome} (${b.citta}) verrà eliminata. Se ha veicoli o noleggi collegati l'operazione sarà rifiutata: in quel caso disattivala.`,
      confirmLabel: 'Elimina',
      danger: true,
    });
    if (!ok) return;
    this.api.delete(b.id).subscribe(() => {
      this.toast.success('Filiale eliminata');
      this.reload();
    });
  }
}
