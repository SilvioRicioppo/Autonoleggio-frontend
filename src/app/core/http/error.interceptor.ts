import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiErrorBody } from '../models/api.models';
import { ToastService } from '../ui/toast.service';
import { AuthService } from '../auth/auth.service';


export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

/** Estrae un messaggio leggibile da qualsiasi errore HTTP. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Server non raggiungibile. Controlla la connessione e riprova.';
    const body = err.error as Partial<ApiErrorBody> | null;
    if (body && typeof body === 'object' && body.message) {
      const details = body.details?.length ? ` (${body.details.slice(0, 3).join('; ')})` : '';
      return body.message + details;
    }
    return `Errore ${err.status}`;
  }
  return 'Errore imprevisto';
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && !req.context.get(SKIP_ERROR_TOAST)) {
        if (err.status === 401) {
          // Sessione scaduta o token non valido: si riparte dal login Keycloak
          toast.warning('Sessione scaduta, effettua di nuovo il login.');
          void auth.login();
        } else {
          toast.error(apiErrorMessage(err));
        }
      }
      return throwError(() => err);
    }),
  );
};

