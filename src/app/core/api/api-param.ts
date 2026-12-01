import { HttpContext, HttpParams } from '@angular/common/http';
import { SKIP_ERROR_TOAST } from '../http/error.interceptor';

/** Costruisce HttpParams ignorando i valori null/undefined/stringa vuota. */
export function buildParams(obj: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null && v !== undefined && v !== '') params = params.set(k, String(v));
  }
  return params;
}

/** Context per le richieste il cui errore è gestito dal chiamante (es. pagina "non trovato"). */
export const silentContext = () => new HttpContext().set(SKIP_ERROR_TOAST, true);
