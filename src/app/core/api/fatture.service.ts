import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Fattura } from '../models/api.models';
import { silentContext } from './api-param';

@Injectable({ providedIn: 'root' })
export class FattureService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/fatture`;

  findById(id: number): Observable<Fattura> {
    return this.http.get<Fattura>(`${this.base}/${id}`, { context: silentContext() });
  }

  findByPagamento(idPagamento: number): Observable<Fattura> {
    return this.http.get<Fattura>(`${this.base}/pagamento/${idPagamento}`);
  }
}
