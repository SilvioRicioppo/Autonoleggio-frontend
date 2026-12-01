import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DisponibiliParams, Veicolo, VeicoloRequest, VeicoloSummary } from '../models/api.models';
import { buildParams, silentContext } from './api-param';

@Injectable({ providedIn: 'root' })
export class VeicoliService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/veicoli`;

  findAll(): Observable<VeicoloSummary[]> {
    return this.http.get<VeicoloSummary[]>(this.base);
  }

  findById(id: number, silent = false): Observable<Veicolo> {
    return this.http.get<Veicolo>(`${this.base}/${id}`, silent ? { context: silentContext() } : {});
  }

  findDisponibili(p: DisponibiliParams, silent = false): Observable<VeicoloSummary[]> {
    return this.http.get<VeicoloSummary[]>(`${this.base}/disponibili`, {
      params: buildParams({ ...p }),
      ...(silent ? { context: silentContext() } : {}),
    });
  }

  create(dto: VeicoloRequest): Observable<Veicolo> {
    return this.http.post<Veicolo>(this.base, dto);
  }

  update(id: number, dto: VeicoloRequest): Observable<Veicolo> {
    return this.http.put<Veicolo>(`${this.base}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
