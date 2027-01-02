import { Component, computed, input } from '@angular/core';
import { ValueColumn } from '../../services/insights';
import { plain } from '../../services/money';
import { heights } from '../column-chart/column-chart';

const MANY = 7;   // bij meer staven is er enkel plaats voor het bedrag van de aangeduide

// Staven met het bedrag erboven, in een pop-up op een computer: per dag, per week of per maand
@Component({
  selector: 'app-value-chart',
  host: { class: 'vlak' },
  template: `
    <h3>{{ title() }}</h3>
    <div class="waardestaven" [style.--aantal]="columns().length > MANY ? MANY : columns().length" [style.--langste]="longest()">
      @for (column of columns(); track $index) {
        <span [class.deze]="column.isMarked">
          @if (column.cents && (column.isMarked || columns().length <= MANY)) {
            <b>{{ plain(column.cents) }}</b>
          }
          <i [class.leeg]="!column.cents" [style.--deel]="sizes()[$index] / 100"></i>
          <small>{{ column.label }}</small>
        </span>
      }
    </div>
  `
})
export class ValueChart {
  title = input.required<string>();
  columns = input.required<ValueColumn[]>();

  MANY = MANY;
  plain = plain;

  // Elke staaf als deel van 100
  sizes = computed(() => heights(this.columns().map((column) => column.cents), 8));
  longest = computed(() => Math.max(1, ...this.columns().map((column) => plain(column.cents).length)));
}
