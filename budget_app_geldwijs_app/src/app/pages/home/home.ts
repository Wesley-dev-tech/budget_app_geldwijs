import { Component, OnInit, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronRight, faPlus } from '@fortawesome/free-solid-svg-icons';
import { ColumnChart, heights } from '../../components/column-chart/column-chart';
import { ExampleBar } from '../../components/example-bar/example-bar';
import { RecentTiles } from '../../components/recent-tiles/recent-tiles';
import { RING } from '../../services/brand';
import { Clock } from '../../services/clock';
import { addDays, addMonths, dayName, monthName, monthOf, monthsOfYear, weekday } from '../../services/dates';
import { Draft } from '../../services/draft';
import { Example } from '../../services/example';
import { perTile } from '../../services/groups';
import { Ledger } from '../../services/ledger';
import { euro, percent } from '../../services/money';
import { Sheets } from '../../services/sheets';
import { Share, breakdown, largestAndRest, newestFirst, total } from '../../services/totals';
import { View } from '../../services/view';

// De kleuren van de delen in de balk, van het thema
const SHADES = ['wijn', 'staaf', 'roos', 'rest'];

// Home: wat er deze maand nog over is, de uitgaven van deze week, wat er gespaard is,
// waar het geld naartoe gaat en de laatste verrichtingen
@Component({
  selector: 'app-home',
  imports: [ColumnChart, ExampleBar, FaIconComponent, RecentTiles],
  host: { class: 'scherm overzicht' },
  template: `
    <div class="thuis" [style.--langste]="longest()">
      <div class="tegels">
        <section class="kaart donker" aria-label="Saldo van deze maand">
          <div class="meter">
            <svg viewBox="12 12 176 176" aria-hidden="true">
              <path class="ring-spoor" [attr.d]="RING.path" />
              <path class="ring-deel" pathLength="100" [attr.d]="RING.path" [style.stroke-dasharray]="ring()"
                    [style.opacity]="spent() ? 1 : 0" />
              <g class="ring-wijzer" [style.transform]="hand()">
                <path stroke-width="7" d="M100 89L143 100L100 111Z" />
                <circle cx="100" cy="100" r="16" stroke="none" />
              </g>
            </svg>
            <small>{{ ringText() }}</small>
          </div>
          <div class="saldo">
            <span>{{ left() < 0 ? 'Tekort deze maand' : 'Nog over deze maand' }}</span>
            <strong [style.--lang]="euro(left()).length">{{ euro(left()) }}</strong>
          </div>
        </section>
        <button type="button" class="actie glas" aria-label="Inkomsten toevoegen" [disabled]="!ledger.isReady()"
                (click)="draft.open('income')">
          <span>
            <small>Inkomsten</small>
            <b>{{ euro(income()) }}</b>
          </span>
          <fa-icon [icon]="faPlus" />
        </button>
        <button type="button" class="actie glas" aria-label="Uitgaven toevoegen" [disabled]="!ledger.isReady()"
                (click)="draft.open('expense')">
          <span>
            <small>Uitgaven</small>
            <b>{{ euro(expense()) }}</b>
          </span>
          <fa-icon class="uit" [icon]="faPlus" />
        </button>
      </div>
      <div class="duo">
        <section class="tegeltje glas" aria-label="Uitgaven van deze week">
          <small>Uitgaven deze week</small>
          <strong>{{ euro(weekTotal()) }}</strong>
          <div class="week">
            @for (day of week(); track day.date) {
              <button type="button" [class.nu]="day.date === clock.today()" [attr.aria-label]="day.name + ', uitgaven ' + euro(day.cents)"
                      (click)="sheets.openDay(day.date)">
                <span><i [style.height.%]="day.height"></i></span>
                <b>{{ 'MDWDVZZ'[$index] }}</b>
              </button>
            }
          </div>
        </section>
        <button type="button" class="tegeltje glas" [attr.aria-label]="'Gespaard in ' + year() + ': ' + euro(saved()) + ', toon alles'"
                (click)="sheets.openSavings()">
          <small>Gespaard in {{ year() }}</small>
          <strong>{{ euro(saved()) }}</strong>
          <app-column-chart [columns]="savedPerMonth()" />
        </button>
      </div>
      <section class="kader glas balkvak" aria-label="Verdeling van de uitgaven van deze maand">
        <div class="kopje">
          <h2>Waar gaat het geld naar?</h2>
          @if (categoryCount() > 4) {
            <button type="button" class="alles" [attr.aria-label]="'Toon alle ' + categoryCount() + ' categorieën'" (click)="openAll()">Alle {{ categoryCount() }}<fa-icon [icon]="faChevronRight" /></button>
          }
        </div>
        <div class="balk" aria-hidden="true" (click)="openAll()">
          @for (share of shares(); track $index) {
            <i [style.flex]="flex(share)" [style.background]="shade($index)"></i>
          }
        </div>
        <div class="balklijst">
          @for (share of shares(); track $index) {
            <button type="button" (click)="openShare(share)">
              <i [style.background]="shade($index)"></i>
              <span>{{ share.name }}</span>
              <b>{{ share.percent }}</b>
            </button>
          } @empty {
            <p class="noot">Nog geen uitgaven deze maand.</p>
          }
        </div>
      </section>
      <section class="kader glas laatste" aria-label="Laatste verrichtingen">
        <div class="kopje">
          <h2>Laatste verrichtingen</h2>
          @if (list().length) {
            <button type="button" class="alles" (click)="sheets.openMonth(clock.month())">Alles<fa-icon [icon]="faChevronRight" /></button>
          }
        </div>
        @if (latest().length) {
          <app-recent-tiles [lines]="latest()" (chosen)="draft.open($event.category.typeCode, $event)" />
        } @else {
          <p class="noot">Nog niets ingevuld. Voeg hierboven je eerste inkomsten of uitgaven toe.</p>
          @if (!ledger.isExample() && !ledger.hasOwnTransactions()) {
            <button type="button" class="knop licht" (click)="example.start()">Bekijk het voorbeeld</button>
          }
        }
      </section>
    </div>
    <app-example-bar />
  `,
})
export class Home implements OnInit {
  ledger = inject(Ledger);
  clock = inject(Clock);
  draft = inject(Draft);
  sheets = inject(Sheets);
  example = inject(Example);
  private view = inject(View);

  faChevronRight = faChevronRight;
  faPlus = faPlus;

  euro = euro;

  // Deze maand
  list = computed(() => this.ledger.occurrencesOf(this.clock.month()));
  income = computed(() => total(this.list(), 'income'));
  expense = computed(() => total(this.list(), 'expense'));
  left = computed(() => this.income() - this.expense());
  // Hoeveel procent van de inkomsten al uitgegeven is
  spent = computed(() => (this.income() ? (this.expense() / this.income()) * 100 : this.expense() ? 100 : 0));
  RING = RING;
  private filled = computed(() => Math.min(this.spent(), 100));
  ring = computed(() => `${this.filled()} 200`);
  // De wijzer wijst naar het einde van het gekleurde deel
  hand = computed(() => `rotate(${RING.start + (RING.sweep * this.filled()) / 100}deg)`);
  ringText = computed(() => (this.income() ? `${percent(this.spent())} uitgegeven` : this.expense() ? 'geen inkomsten' : 'niets ingevuld'));

  // Deze week. Dagen die nog moeten komen blijven leeg, enkel het voorbeeld toont een volle week.
  week = computed(() => {
    const today = this.clock.today();
    const dates = Array.from({ length: 7 }, (_, i) => addDays(today, i - weekday(today)));
    const cents = dates.map((date) => {
      if (date > today && !this.ledger.isExample()) {
        return 0;
      }
      return total(this.ledger.occurrencesOf(monthOf(date)).filter((o) => o.date === date), 'expense');
    });
    const sizes = heights(cents);
    return dates.map((date, i) => ({ date: date, name: dayName(date), cents: cents[i], height: sizes[i] }));
  });
  weekTotal = computed(() => this.week().reduce((sum, day) => sum + day.cents, 0));

  // Gespaard dit jaar
  year = computed(() => this.clock.today().slice(0, 4));
  savedPerMonth = computed(() => {
    const savings = this.sheets.savings();
    return monthsOfYear(this.year()).map((month) => ({
      label: monthName(month)[0].toUpperCase(), cents: total(savings.filter((o) => monthOf(o.date) === month), 'expense'), isNow: month === this.clock.month(),
    }));
  });
  saved = computed(() => this.savedPerMonth().reduce((sum, month) => sum + month.cents, 0));

  // De verdeling van de uitgaven
  shares = computed(() => largestAndRest(this.list()));
  categoryCount = computed(() => breakdown(this.list()).length);

  // Wat er het laatst gebeurde, tot en met vandaag, van deze en de vorige maand
  latest = computed(() => {
    const today = this.clock.today();
    const month = this.clock.month();
    const recent = [...this.ledger.occurrencesOf(month), ...this.ledger.occurrencesOf(addMonths(month, -1))].filter((o) => o.date <= today);
    return perTile(newestFirst(recent).slice(0, 18), today);
  });

  // De 4 bedragen in de tegels zijn altijd even groot: het langste bepaalt de maat
  longest = computed(() => Math.max(...[this.income(), this.expense(), this.weekTotal(), this.saved()].map((cents) => euro(cents).length)));

  // Op Home begint Maand opnieuw bij de maand van vandaag
  ngOnInit() {
    this.view.chosenMonth.set(this.clock.month());
  }

  shade(index: number) {
    return `var(--${SHADES[index]})`;
  }
  flex(share: Share) {
    return Math.max(share.cents / this.expense(), 0.02);
  }
  openAll() {
    this.sheets.openAllCategories({ month: this.clock.month(), wholeYear: false });
  }
  openShare(share: Share) {
    if (share.category) {
      this.sheets.openCategory(share.category, { month: this.clock.month(), wholeYear: false });
    } else {
      this.openAll();
    }
  }
}
