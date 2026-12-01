import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Filiale, FilialeRequest } from '../models/api.models';
import { buildParams } from './api-param';

@Injectable({ providedIn: 'root' })
export class FilialiService {

  private readonly http = inject(HttpClient);
  private readonly base =  `${environment.apiUrl}/filiali`;

  findAll(soloAttive = false): Observable<Filiale[]> {
    return this.http.get<Filiale[]>(this.base, { params: buildParams({ soloAttive }) });
  }

  findById(id: number): Observable<Filiale> {
    return this.http.get<Filiale>(`${this.base}/${id}`);
  }

  create(dto: FilialeRequest): Observable<Filiale> {
    return this.http.post<Filiale>(this.base, dto);
  }

  update(id: number, dto: FilialeRequest): Observable<Filiale> {
    return this.http.put<Filiale>(`${this.base}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

}
