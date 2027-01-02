import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { iconOf } from '../../services/icons';
import { plain } from '../../services/money';
import { Share } from '../../services/totals';

// De uitgaven per categorie in een pop-up op een computer: een icoon, de naam, een balk en het bedrag
@Component({
  selector: 'app-share-bars',
  imports: [FaIconComponent],
  host: { class: 'vlak' },
  template: `
    <h3>Per categorie</h3>
    <ul class="deellijst">
      @for (share of shares(); track share.name) {
        <li>
          <fa-icon [icon]="iconOf(share.category?.icon ?? 'layer-group')" />
          <span>{{ share.name }}</span>
          <span class="staaf"><i [style.width.%]="width(share)"></i></span>
          <b>{{ plain(share.cents) }}</b>
        </li>
      } @empty {
        <li class="niets">Nog geen uitgaven</li>
      }
    </ul>
  `
})
export class ShareBars {
  shares = input.required<Share[]>();

  iconOf = iconOf;
  plain = plain;

  private largest = computed(() => Math.max(1, ...this.shares().map((share) => share.cents)));

  width(share: Share) {
    return Math.max(4, (share.cents / this.largest()) * 100);
  }
}
