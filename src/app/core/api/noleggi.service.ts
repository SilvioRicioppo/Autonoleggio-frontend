import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Noleggio, NoleggioRequest, NoleggioSummary, StatoNoleggio } from '../models/api.models';
import { buildParams, silentContext } from './api-param';

@Injectable({ providedIn: 'root' })
export class NoleggiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/noleggi`;

  create(dto: NoleggioRequest): Observable<Noleggio> {
    return this.http.post<Noleggio>(this.base, dto);
  }

  miei(): Observable<NoleggioSummary[]> {
    return this.http.get<NoleggioSummary[]>(`${this.base}/miei`);
  }

  /** Solo admin. */
  findAll(stato?: StatoNoleggio | null): Observable<NoleggioSummary[]> {
    return this.http.get<NoleggioSummary[]>(this.base, { params: buildParams({ stato }) });
  }

  findById(id: number, silent = false): Observable<Noleggio> {
    return this.http.get<Noleggio>(`${this.base}/${id}`, silent ? { context: silentContext() } : {});
  }

  annulla(id: number): Observable<Noleggio> {
    return this.http.patch<Noleggio>(`${this.base}/${id}/annulla`, null);
  }

  /** Solo admin: PRENOTATO -> IN_CORSO. */
  avvia(id: number): Observable<Noleggio> {
    return this.http.patch<Noleggio>(`${this.base}/${id}/avvia`, null);
  }

  /** Solo admin: IN_CORSO -> CONCLUSO. */
  concludi(id: number, kmFinali: number): Observable<Noleggio> {
    return this.http.patch<Noleggio>(`${this.base}/${id}/concludi`, { kmFinali });
  }
}
