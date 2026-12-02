import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty">
      <div class="icon" aria-hidden="true">{{ icon() }}</div>
      <h3>{{ title() }}</h3>
      @if (text()) { <p class="muted">{{ text() }}</p> }
      <ng-content />
    </div>
  `,
  styles: `
    .empty { text-align: center; padding: 3rem 1rem; }
    .icon { font-size: 2.4rem; margin-bottom: 0.5rem; }
    p { max-width: 42ch; margin-inline: auto; }
  `,
})
export class EmptyStateComponent {
  readonly icon = input('🗂️');
  readonly title = input.required<string>();
  readonly text = input('');
}
