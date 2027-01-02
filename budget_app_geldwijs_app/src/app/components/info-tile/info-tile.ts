import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { iconOf } from '../../services/icons';

// Een tegel met uitleg in een pop-up: links een icoon of een teken, ernaast een titel met een zin eronder
@Component({
  selector: 'app-info-tile',
  imports: [FaIconComponent],
  host: { class: 'keuzerij' },
  template: `
    <span class="vak">
      @if (mark()) {
        <b class="teken">{{ mark() }}</b>
      } @else {
        <fa-icon [icon]="iconOf(icon())" />
      }
    </span>
    <span>
      <b>{{ title() }}</b>
      <small>{{ text() }}</small>
    </span>
    <ng-content />
  `
})
export class InfoTile {
  icon = input('');
  mark = input('');   // in plaats van een icoon, bv. het nummer van een stap
  title = input.required<string>();
  text = input.required<string>();

  iconOf = iconOf;
}
