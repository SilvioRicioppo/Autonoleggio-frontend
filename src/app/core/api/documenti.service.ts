import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Documento, DocumentoRequest } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class DocumentiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/documenti`;

  findMiei(): Observable<Documento[]> {
    return this.http.get<Documento[]>(this.base);
  }

  /** Solo admin. */
  findByUtente(idUtente: number): Observable<Documento[]> {
    return this.http.get<Documento[]>(`${this.base}/utente/${idUtente}`);
  }

  create(dto: DocumentoRequest): Observable<Documento> {
    return this.http.post<Documento>(this.base, dto);
  }

  update(id: number, dto: DocumentoRequest): Observable<Documento> {
    return this.http.put<Documento>(`${this.base}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
