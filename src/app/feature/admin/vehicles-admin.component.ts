import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { FilialiService } from '../../core/api/filiali.service';
import { SegmentiService } from '../../core/api/segmenti.service';
import { VeicoliService } from '../../core/api/veicoli.service';
import { Filiale, Segmento, VeicoloSummary } from '../../core/models/api.models';
import { ConfirmService } from '../../core/ui/confirm.service';
import { ToastService } from '../../core/ui/toast.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { ModalComponent } from '../../shared/modal.component';

const TARGA_REGEX = /^[A-Z]{2}\d{3}[A-Z]{2}$/;
const targaValidator = (c: AbstractControl): ValidationErrors | null => {
  const v = String(c.value ?? '').trim();
  return !v || TARGA_REGEX.test(v.toUpperCase()) ? null : { targa: true };
};

@Component({
  selector: 'app-vehicles-admin',
  imports: [CurrencyPipe, ReactiveFormsModule, LoaderComponent, EmptyStateComponent, ModalComponent],
  template: `
    <div class="page-header">
      <div><h1>Flotta</h1><p>Veicoli del catalogo.</p></div>
      <button type="button" class="btn" (click)="openForm(null)">+ Nuovo veicolo</button>
    </div>

    <div class="toolbar">
      <input type="search" placeholder="Cerca marca, modello, categoria, città…" aria-label="Cerca veicoli"
             [value]="query()" (input)="query.set($any($event.target).value)" />
    </div>

    <div class="card tight">
      @if (loading()) {
        <app-loader />
      } @else if (visible().length === 0) {
        <app-empty-state icon="🚗" title="Nessun veicolo" text="Aggiungi il primo veicolo o modifica la ricerca." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Veicolo</th><th>Categoria</th><th>Città</th><th class="right">Tariffa</th><th>Stato</th><th></th></tr></thead>
            <tbody>
              @for (v of visible(); track v.id) {
                <tr>
                  <td><strong>{{ v.marca }} {{ v.modello }}</strong></td>
                  <td>{{ v.nomeSegmento }}</td>
                  <td>{{ v.cittaFiliale }}</td>
                  <td class="right">{{ v.tariffaGiornaliera | currency: 'EUR' }}</td>
                  <td>
                    @if (v.disponibile) { <span class="badge ok">Disponibile</span> }
                    @else { <span class="badge">Non disponibile</span> }
                  </td>
                  <td class="actions">
                    <button type="button" class="btn secondary sm" (click)="openForm(v)">Modifica</button>
                    <button type="button" class="btn danger-outline sm" (click)="remove(v)">Elimina</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (formOpen()) {
      <app-modal [title]="editingId() ? 'Modifica veicolo' : 'Nuovo veicolo'" [wide]="true" (closed)="formOpen.set(false)">
        <form id="veh-form" class="form-grid" [formGroup]="form" (ngSubmit)="submit()">
          <div class="field">
            <label for="v-targa">Targa</label>
            <input id="v-targa" type="text" formControlName="targa" maxlength="7" class="mono upper" autocomplete="off" />
            @if (form.controls.targa.touched && form.controls.targa.errors) { <span class="error">Formato non valido (es. AB123CD).</span> }
          </div>
          <div class="field">
            <label for="v-km">Chilometri</label>
            <input id="v-km" type="number" min="0" formControlName="km" />
            @if (form.controls.km.touched && form.controls.km.errors) { <span class="error">Valore non valido.</span> }
          </div>
          <div class="field">
            <label for="v-marca">Marca</label>
            <input id="v-marca" type="text" formControlName="marca" maxlength="50" />
            @if (form.controls.marca.touched && form.controls.marca.errors) { <span class="error">Obbligatoria.</span> }
          </div>
          <div class="field">
            <label for="v-modello">Modello</label>
            <input id="v-modello" type="text" formControlName="modello" maxlength="50" />
            @if (form.controls.modello.touched && form.controls.modello.errors) { <span class="error">Obbligatorio.</span> }
          </div>
          <div class="field">
            <label for="v-seg">Categoria</label>
            <select id="v-seg" formControlName="idSegmento">
              <option [ngValue]="0" disabled>Seleziona…</option>
              @for (s of segmenti(); track s.id) { <option [ngValue]="s.id">{{ s.nome }} ({{ s.tariffa | currency: 'EUR' }}/g)</option> }
            </select>
          </div>
          <div class="field">
            <label for="v-fil">Filiale</label>
            <select id="v-fil" formControlName="idFiliale">
              <option [ngValue]="0" disabled>Seleziona…</option>
              @for (f of filiali(); track f.id) { <option [ngValue]="f.id">{{ f.nome }} — {{ f.citta }}{{ f.attiva ? '' : ' (non attiva)' }}</option> }
            </select>
          </div>
          <div class="field full">
            <label for="v-desc">Descrizione</label>
            <textarea id="v-desc" formControlName="descrizione" maxlength="255"></textarea>
          </div>
          <label class="check full"><input type="checkbox" formControlName="disponibile" /> Disponibile al noleggio</label>
        </form>
        <ng-container modal-actions>
          <button type="button" class="btn secondary" (click)="formOpen.set(false)">Annulla</button>
          <button type="submit" form="veh-form" class="btn" [disabled]="saving()">Salva</button>
        </ng-container>
      </app-modal>
    }
  `,
  styles: `
    .toolbar { margin-bottom: 1rem; max-width: 380px; }
    .upper { text-transform: uppercase; }
  `,
})
export class VehiclesAdminComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(VeicoliService);
  private readonly filialiApi = inject(FilialiService);
  private readonly segmentiApi = inject(SegmentiService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly vehicles = signal<VeicoloSummary[]>([]);
  protected readonly filiali = signal<Filiale[]>([]);
  protected readonly segmenti = signal<Segmento[]>([]);
  protected readonly loading = signal(true);
  protected readonly query = signal('');

  protected readonly formOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    targa: ['', [Validators.required, targaValidator]],
    marca: ['', [Validators.required, Validators.maxLength(50)]],
    modello: ['', [Validators.required, Validators.maxLength(50)]],
    descrizione: ['', Validators.maxLength(255)],
    km: [0, [Validators.required, Validators.min(0)]],
    disponibile: [true],
    idSegmento: [0, Validators.min(1)],
    idFiliale: [0, Validators.min(1)],
  });

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.vehicles();
    return this.vehicles().filter((v) =>
      `${v.marca} ${v.modello} ${v.nomeSegmento} ${v.cittaFiliale}`.toLowerCase().includes(q),
    );
  });

  ngOnInit() {
    forkJoin({ filiali: this.filialiApi.findAll(), segmenti: this.segmentiApi.findAll() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((d) => {
        this.filiali.set(d.filiali);
        this.segmenti.set(d.segmenti);
      });
    this.reload();
  }

  private reload() {
    this.api
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.vehicles.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openForm(v: VeicoloSummary | null) {
    if (!v) {
      this.editingId.set(null);
      this.form.reset({ targa: '', marca: '', modello: '', descrizione: '', km: 0, disponibile: true, idSegmento: 0, idFiliale: 0 });
      this.formOpen.set(true);
      return;
    }
    // Il riepilogo non ha targa, km e id di filiale/categoria: carichiamo il dettaglio completo
    this.api.findById(v.id).subscribe((d) => {
      this.editingId.set(d.id);
      this.form.reset({
        targa: d.targa,
        marca: d.marca,
        modello: d.modello,
        descrizione: d.descrizione ?? '',
        km: d.km,
        disponibile: d.disponibile,
        idSegmento: d.idSegmento,
        idFiliale: d.idFiliale,
      });
      this.formOpen.set(true);
    });
  }

  protected submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto = { ...v, targa: v.targa.trim().toUpperCase(), descrizione: v.descrizione.trim() || null };
    const id = this.editingId();

    this.saving.set(true);
    (id ? this.api.update(id, dto) : this.api.create(dto)).subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(id ? 'Veicolo aggiornato' : 'Veicolo creato');
        this.reload();
      },
      error: () => this.saving.set(false),
    });
  }

  protected async remove(v: VeicoloSummary) {
    const ok = await this.confirm.ask({
      title: 'Eliminare il veicolo?',
      message: `${v.marca} ${v.modello} verrà rimosso dalla flotta. Se ha noleggi collegati l'operazione potrebbe essere rifiutata.`,
      confirmLabel: 'Elimina',
      danger: true,
    });
    if (!ok) return;
    this.api.delete(v.id).subscribe(() => {
      this.toast.success('Veicolo eliminato');
      this.reload();
    });
  }
}
