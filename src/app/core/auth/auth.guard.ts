import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthGuardData, createAuthGuard } from 'keycloak-angular';

/**
 * - non loggato  -> redirect al login Keycloak, poi torna alla pagina richiesta
 * - loggato ma senza il ruolo richiesto (data: { role: 'ADMIN' }) -> /forbidden
 * - rotta senza `data.role` -> basta essere autenticati
 */
const isAccessAllowed = async (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
  authData: AuthGuardData,
): Promise<boolean | UrlTree> => {
  const router = inject(Router);
  const { authenticated, grantedRoles, keycloak } = authData;

  if (!authenticated) {
    await keycloak.login({ redirectUri: window.location.origin + state.url });
    return false;
  }

  const requiredRole = route.data['role'] as string | undefined;
  if (!requiredRole || grantedRoles.realmRoles.includes(requiredRole)) {
    return true;
  }
  return router.parseUrl('/forbidden');
};

export const authGuard = createAuthGuard<CanActivateFn>(isAccessAllowed);
