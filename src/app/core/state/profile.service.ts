import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, switchMap, take } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { DocumentiService } from '../api/documenti.service';
import { UtentiService } from '../api/utenti.service';
import { Documento, Utente } from '../models/api.models';


@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly auth = inject(AuthService);
  private readonly utenti = inject(UtentiService);
  private readonly documenti = inject(DocumentiService);

  readonly profile = signal<Utente | null>(null);
  readonly documents = signal<Documento[]>([]);
  readonly loading = signal(false);
  readonly loaded = signal(false);

  readonly profileComplete = computed(() => {
    const p = this.profile();
    return !!p?.codiceFiscale && !!p?.dataNascita;
  });
  readonly validLicense = computed(() => this.documents().some((d) => d.tipo === 'PATENTE' && !d.scaduto));
  readonly readyToBook = computed(() => this.profileComplete() && this.validLicense());

  /** Cosa manca per poter prenotare (vuoto = tutto a posto). */
  readonly missing = computed<string[]>(() => {
    const out: string[] = [];
    if (!this.profileComplete()) out.push('codice fiscale e data di nascita');
    if (!this.validLicense()) out.push('una patente valida');
    return out;
  });

  /**
   * Emette (una volta) quando il caricamento iniziale è finito. Le pagine protette lo usano prima
   * delle loro chiamate, così la creazione JIT dell'utente avviene una sola volta, da /utenti/me.
   */
  readonly ready$ = toObservable(this.loaded).pipe(filter(Boolean), take(1));

  constructor() {
    effect(() => {
      const logged = this.auth.authenticated();
      untracked(() => (logged ? this.refresh() : this.clear()));
    });
  }

  refresh() {
    this.loading.set(true);
    // IN SEQUENZA e non in parallelo: la prima chiamata a /utenti/me crea l'utente locale (provisioning JIT);
    // due chiamate simultanee al primo accesso potrebbero tentare di crearlo due volte.
    this.utenti
      .me(true)
      .pipe(
        switchMap((profile) => this.documenti.findMiei().pipe(map((docs) => ({ profile, docs })))),
      )
      .subscribe({
        next: ({ profile, docs }) => {
          this.profile.set(profile);
          this.documents.set(docs);
          this.loading.set(false);
          this.loaded.set(true);
        },
        error: () => {
          this.loading.set(false);
          this.loaded.set(true);
        },
      });
  }

  setProfile(p: Utente) { this.profile.set(p); }
  setDocuments(docs: Documento[]) { this.documents.set(docs); }

  private clear() {
    this.profile.set(null);
    this.documents.set([]);
    this.loaded.set(false);
  }
}
