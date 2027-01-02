import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCheck, faPlus, faRepeat, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { ScrollHint } from '../../directives/scroll-hint';
import { TypeCode } from '../../models/category';
import { Occurrence } from '../../models/transaction';
import { Draft } from '../../services/draft';
import { Fixed } from '../../services/fixed';
import { Ledger } from '../../services/ledger';
import { euro } from '../../services/money';
import { Notices } from '../../services/notices';
import { Screen } from '../../services/screen';
import { FactList } from '../fact-list/fact-list';
import { iconOf } from '../../services/icons';

// Hoe het heet bij geen of meer, en bij 1
const NAMES: Record<TypeCode, { many: string; one: string }> = {
  income: { many: 'vaste inkomsten', one: 'vast inkomen' },
  expense: { many: 'vaste uitgaven', one: 'vaste uitgave' }
};

// De keuze op een computer, als 2 tegels
const TYPES: { code: TypeCode; name: string; icon: string }[] = [
  { code: 'income', name: 'Inkomsten', icon: 'plus' },
  { code: 'expense', name: 'Uitgaven', icon: 'minus' }
];

// Het venster met de vaste bedragen: alles wat elke week of elke maand terugkomt, met wat het deze maand samen is.
// Een bedrag wijzig je in het formulier. Daarna keert de app terug naar dit venster.
@Component({
  selector: 'app-fixed-dialog',
  imports: [FaIconComponent, FactList, Modal, ScrollHint],
  template: `
    <dialog class="venster blad" aria-labelledby="fixed-title" [appModal]="notices.current() === null" (closed)="close()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="faRepeat" /></span>
        <div class="tekst">
          <h2 id="fixed-title" tabindex="-1">Vaste bedragen</h2>
          <small>{{ fixed.list().length ? 'Tik op een bedrag om te wijzigen' : 'Komen elke week of elke maand terug' }}</small>
        </div>
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="close()"><fa-icon [icon]="faXmark" /></button>
      </div>
      <div class="vastkop">
        @if (!screen.isDesktop()) {
          <div class="wissel" role="group" aria-label="Soort" [attr.data-stand]="isExpense() ? 1 : 0">
            <button type="button" [attr.aria-pressed]="!isExpense()" (click)="fixed.type.set('income')">Inkomsten</button>
            <button type="button" [attr.aria-pressed]="isExpense()" (click)="fixed.type.set('expense')">Uitgaven</button>
          </div>
        }
        <div class="donker vastsom" role="status">
          <span><b>Samen in {{ fixed.monthName() }}</b><small>{{ count() }}</small></span>
          <strong>{{ total() }}</strong>
        </div>
        @if (screen.isDesktop()) {
          @for (type of TYPES; track type.code) {
            <button type="button" class="keuzerij" role="radio" [attr.aria-checked]="fixed.type() === type.code" (click)="fixed.type.set(type.code)">
              <span class="vak"><fa-icon [icon]="iconOf(type.icon)" /></span>
              <span><b>{{ type.name }}</b><small>{{ countOf(type.code) }}</small></span>
              <span class="vink"><fa-icon [icon]="faCheck" /></span>
            </button>
          }
        }
      </div>
      @if (screen.isDesktop()) {
        <app-fact-list class="vastcijfers" title="In cijfers" [facts]="fixed.facts()" />
      }
      <div class="blad-lijst vastlijst" appScrollHint>
        @for (item of fixed.list(); track item.key) {
          <button type="button" class="regel" (click)="edit(item.next)">
            <span class="vak" [class.in]="!isExpense()"><fa-icon [icon]="iconOf(item.next.category.icon)" /></span>
            <span><b>{{ item.title }}</b><small>{{ item.rhythm }}</small></span>
            <span class="geld" [class.in]="!isExpense()">{{ item.amount }}@if (item.note) { <small>{{ item.note }}</small> }</span>
          </button>
        } @empty {
          <p>Nog geen {{ names().many }}.</p>
        }
      </div>
      <div class="row g-2 venster-voet">
        <div class="col">
          <button type="button" class="knop" [class]="isExpense() ? 'wijn' : 'framboos'" [disabled]="!ledger.isReady()" (click)="edit(null)">
            <fa-icon [icon]="faPlus" />{{ isExpense() ? 'Vaste uitgave' : 'Vaste inkomsten' }} toevoegen
          </button>
        </div>
      </div>
    </dialog>
  `
})
export class FixedDialog {
  private router = inject(Router);
  private draft = inject(Draft);
  fixed = inject(Fixed);
  ledger = inject(Ledger);
  notices = inject(Notices);
  screen = inject(Screen);

  faCheck = faCheck;
  faPlus = faPlus;
  faRepeat = faRepeat;
  faXmark = faXmark;
  iconOf = iconOf;

  TYPES = TYPES;

  isExpense = computed(() => this.fixed.type() === 'expense');
  names = computed(() => NAMES[this.fixed.type()]);
  total = computed(() => euro(this.fixed.total()));
  count = computed(() => this.countOf(this.fixed.type()));

  countOf(type: TypeCode) {
    const count = this.fixed.countOf(type);
    return `${count} ${count === 1 ? NAMES[type].one : NAMES[type].many}`;
  }

  // De volgende keer staan de uitgaven er weer eerst
  close() {
    this.fixed.type.set('expense');
    this.router.navigate(['/instellingen']);
  }

  // null: een nieuw vast bedrag
  edit(occurrence: Occurrence | null) {
    this.draft.open(this.fixed.type(), occurrence, { rhythm: 'month' });
  }
}
