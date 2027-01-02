import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Fact } from '../../services/insights';
import { iconOf } from '../../services/icons';

// Een paar cijfers onder elkaar in een pop-up op een computer, bv. hoeveel keer en het gemiddelde
@Component({
  selector: 'app-fact-list',
  imports: [FaIconComponent],
  host: { class: 'vlak' },
  template: `
    <h3>{{ title() }}</h3>
    <ul class="cijferlijst">
      @for (fact of facts(); track fact.name) {
        <li>
          <fa-icon [icon]="iconOf(fact.icon)" />
          <span>{{ fact.name }}</span>
          <b>{{ fact.value }}</b>
        </li>
      }
    </ul>
  `
})
export class FactList {
  title = input.required<string>();
  facts = input.required<Fact[]>();

  iconOf = iconOf;
}
