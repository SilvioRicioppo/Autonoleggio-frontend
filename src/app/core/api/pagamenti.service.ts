import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagamento, PagamentoRequest } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class PagamentiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/pagamenti`;

  create(dto: PagamentoRequest): Observable<Pagamento> {
    return this.http.post<Pagamento>(this.base, dto);
  }

  findById(id: number): Observable<Pagamento> {
    return this.http.get<Pagamento>(`${this.base}/${id}`);
  }

  findByNoleggio(idNoleggio: number): Observable<Pagamento[]> {
    return this.http.get<Pagamento[]>(`${this.base}/noleggio/${idNoleggio}`);
  }

  /** Solo admin: conferma l'incasso di un pagamento IN_ATTESA. */
  conferma(id: number): Observable<Pagamento> {
    return this.http.patch<Pagamento>(`${this.base}/${id}/conferma`, null);
  }



}
