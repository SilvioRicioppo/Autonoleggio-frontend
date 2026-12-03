import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/empty-state.component';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <div class="container page">
      <app-empty-state icon="🔒" title="Accesso negato"
        text="Non hai i permessi per vedere questa pagina. Se pensi sia un errore, contatta un amministratore.">
        <a class="btn" routerLink="/veicoli">Torna al catalogo</a>
      </app-empty-state>
    </div>
  `,
})
export class ForbiddenComponent {}
