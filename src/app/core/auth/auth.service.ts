import { Injectable, computed, effect, inject, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_EVENT_SIGNAL, KeycloakEventType, ReadyArgs, typeEventArgs } from 'keycloak-angular';

/** Stato di autenticazione esposto come signal, da usare in header, menu, ecc. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(Keycloak);
  private readonly keycloakEvents = inject(KEYCLOAK_EVENT_SIGNAL);

  // Lo stato iniziale si legge direttamente da keycloak-js: l'evento Ready viene emesso durante
  // l'inizializzazione dell'app e questo servizio potrebbe essere creato dopo, perdendolo.
  readonly authenticated = signal(this.keycloak.authenticated ?? false);

  // I valori derivati dipendono da `authenticated`, così i template si aggiornano
  // al login/logout anche se leggono dati di keycloak-js (che non è reattivo).
  readonly isAdmin = computed(() => this.authenticated() && this.keycloak.hasRealmRole('ADMIN'));
  readonly username = computed<string | undefined>(() =>
    this.authenticated() ? this.keycloak.tokenParsed?.['preferred_username'] : undefined,
  );
  readonly displayName = computed<string>(() => {
    if (!this.authenticated()) return '';
    const t = this.keycloak.tokenParsed;
    return (t?.['name'] as string | undefined) ?? (t?.['preferred_username'] as string | undefined) ?? '';
  });
  readonly initials = computed(() =>
    this.displayName()
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join(''),
  );

  constructor() {
    effect(() => {
      const event = this.keycloakEvents();
      if (event.type === KeycloakEventType.Ready) {
        this.authenticated.set(typeEventArgs<ReadyArgs>(event.args));
      }
      if (event.type === KeycloakEventType.AuthSuccess) {
        this.authenticated.set(true);
      }
      if (event.type === KeycloakEventType.AuthLogout) {
        this.authenticated.set(false);
      }
    });
  }

  login(redirectUri = window.location.href): Promise<void> {
    return this.keycloak.login({ redirectUri });
  }

  register(redirectUri = window.location.href): Promise<void> {
    return this.keycloak.register({ redirectUri });
  }

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: window.location.origin });
  }
}
