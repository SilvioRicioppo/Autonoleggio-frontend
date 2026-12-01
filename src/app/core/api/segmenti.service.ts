import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Segmento, SegmentoRequest } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class SegmentiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/segmenti`;

  findAll(): Observable<Segmento[]> {
    return this.http.get<Segmento[]>(this.base);
  }

  findById(id: number): Observable<Segmento> {
    return this.http.get<Segmento>(`${this.base}/${id}`);
  }

  create(dto: SegmentoRequest): Observable<Segmento> {
    return this.http.post<Segmento>(this.base, dto);
  }

  update(id: number, dto: SegmentoRequest): Observable<Segmento> {
    return this.http.put<Segmento>(`${this.base}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
