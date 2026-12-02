import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { DocumentiService } from '../../core/api/documenti.service';
import { UtentiService } from '../../core/api/utenti.service';
import { Documento, TIPO_DOCUMENTO_LABEL, Utente, UtenteSummary } from '../../core/models/api.models';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { LoaderComponent } from '../../shared/loader.component';
import { ModalComponent } from '../../shared/modal.component';

@Component({
  selector: 'app-users-admin',
  imports: [DatePipe, LoaderComponent, EmptyStateComponent, ModalComponent],
  template: `
    <div class="page-header">
      <div><h1>Utenti</h1><p>Clienti con un profilo locale (creato al primo accesso).</p></div>
    </div>

    <div class="toolbar">
      <input type="search" placeholder="Cerca nome o email…" aria-label="Cerca utenti"
             [value]="query()" (input)="query.set($any($event.target).value)" />
    </div>

    <div class="card tight">
      @if (loading()) {
        <app-loader />
      } @else if (visible().length === 0) {
        <app-empty-state icon="👥" title="Nessun utente" text="Nessun utente corrisponde alla ricerca." />
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Nome</th><th>Email</th><th></th></tr></thead>
            <tbody>
              @for (u of visible(); track u.id) {
                <tr>
                  <td><strong>{{ u.nome }} {{ u.cognome }}</strong></td>
                  <td>{{ u.email }}</td>
                  <td class="actions"><button type="button" class="btn secondary sm" (click)="open(u)">Dettagli</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    @if (selected(); as s) {
      <app-modal [title]="s.user.nome + ' ' + s.user.cognome" [wide]="true" (closed)="selected.set(null)">
        <dl class="kv">
          <dt>Email</dt><dd>{{ s.user.email }}</dd>
          <dt>Telefono</dt><dd>{{ s.user.telefono || '—' }}</dd>
          <dt>Codice fiscale</dt><dd class="mono">{{ s.user.codiceFiscale || '—' }}</dd>
          <dt>Data di nascita</dt><dd>{{ s.user.dataNascita ? (s.user.dataNascita | date: 'dd/MM/yyyy') : '—' }}</dd>
          <dt>Noleggi</dt><dd>{{ s.user.numeroNoleggi }}</dd>
        </dl>

        <h3 class="docs-title">Documenti</h3>
        @if (s.docs.length === 0) {
          <p class="muted">Nessun documento caricato.</p>
        } @else {
          <ul class="docs">
            @for (d of s.docs; track d.id) {
              <li>
                <span><strong>{{ labels[d.tipo] }}</strong> <span class="muted mono small">N° {{ d.numero }}</span></span>
                <span class="small">scad. {{ d.scadenza | date: 'dd/MM/yyyy' }}
                  @if (d.scaduto) { <span class="badge danger">Scaduto</span> } @else { <span class="badge ok">Valido</span> }
                </span>
              </li>
            }
          </ul>
        }
      </app-modal>
    }
    @if (detailLoading()) { <div class="no-print"><app-loader label="Carico il dettaglio…" /></div> }
  `,
  styles: `
    .toolbar { margin-bottom: 1rem; max-width: 380px; }
    .docs-title { margin-top: 1.25rem; }
    .docs { list-style: none; margin: 0; padding: 0; }
    .docs li { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; padding: 0.6rem 0; border-bottom: 1px solid var(--border); }
    .docs li:last-child { border-bottom: 0; }
  `,
})
export class UsersAdminComponent implements OnInit {
  private readonly utentiApi = inject(UtentiService);
  private readonly documentiApi = inject(DocumentiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly labels = TIPO_DOCUMENTO_LABEL;
  protected readonly users = signal<UtenteSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly query = signal('');
  protected readonly detailLoading = signal(false);
  protected readonly selected = signal<{ user: Utente; docs: Documento[] } | null>(null);

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.users();
    return this.users().filter((u) => `${u.nome} ${u.cognome} ${u.email}`.toLowerCase().includes(q));
  });

  ngOnInit() {
    this.utentiApi
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.users.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected open(u: UtenteSummary) {
    this.detailLoading.set(true);
    forkJoin({ user: this.utentiApi.findById(u.id), docs: this.documentiApi.findByUtente(u.id) }).subscribe({
      next: (d) => {
        this.selected.set(d);
        this.detailLoading.set(false);
      },
      error: () => this.detailLoading.set(false),
    });
  }
}
