import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <div class="container page">
      <app-empty-state icon="🧭" title="Pagina non trovata" text="L'indirizzo che hai aperto non esiste.">
        <a class="btn" routerLink="/veicoli">Vai al catalogo</a>
      </app-empty-state>
    </div>
  `,
})
export class NotFoundComponent {}
