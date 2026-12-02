import { Component, computed, input } from '@angular/core';
import {
  STATO_NOLEGGIO_META,
  STATO_PAGAMENTO_META,
  StatoNoleggio,
  StatoPagamento,
} from '../core/models/api.models';

const META = { ...STATO_NOLEGGIO_META, ...STATO_PAGAMENTO_META };

/** Badge colorato per lo stato di un noleggio o di un pagamento. */
@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class]="meta().tone">{{ meta().label }}</span>`,
})
export class StatusBadgeComponent {
  readonly stato = input.required<StatoNoleggio | StatoPagamento>();
  protected readonly meta = computed(() => META[this.stato()]);
}
