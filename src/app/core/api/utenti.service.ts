import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Utente, UtenteSummary, UtenteUpdate } from '../models/api.models';
import { silentContext } from './api-param';

@Injectable({ providedIn: 'root' })
export class UtentiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/utenti`;

  /** Alla prima chiamata il backend crea l'utente locale dal token Keycloak. */
  me(silent = false): Observable<Utente> {
    return this.http.get<Utente>(`${this.base}/me`, silent ? { context: silentContext() } : {});
  }

  updateMe(dto: UtenteUpdate): Observable<Utente> {
    return this.http.put<Utente>(`${this.base}/me`, dto);
  }

  /** Solo admin. */
  findAll(): Observable<UtenteSummary[]> {
    return this.http.get<UtenteSummary[]>(this.base);
  }

  /** Solo admin. */
  findById(id: number): Observable<Utente> {
    return this.http.get<Utente>(`${this.base}/${id}`);
  }
}
