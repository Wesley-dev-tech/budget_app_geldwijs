import { Component, ElementRef, computed, effect, inject, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCalendar, faCalendarDay, faChevronLeft, faChevronRight, faFileArrowDown, faMinus, faPlus, faWallet, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Swipe, slideIn } from '../../directives/swipe';
import { saveFile } from '../../platform/platform';
import { Account } from '../../services/account';
import { APP_NAME } from '../../services/brand';
import { Clock } from '../../services/clock';
import { addMonths, capitalize, monthName } from '../../services/dates';
import { euro } from '../../services/money';
import { Notices } from '../../services/notices';
import { PdfWindow } from '../../services/pdf-window';
import { Screen } from '../../services/screen';
import { Theme } from '../../services/theme';
import { balanceName, total } from '../../services/totals';
import { View } from '../../services/view';
import type { toPdf } from '../../pdf/file';
import type { drawOverview } from '../../pdf/overview';
import { PdfPage } from '../pdf-page/pdf-page';

// Een maand of een jaar bewaren als pdf. Links staat het document zoals het bewaard wordt, rechts kies je de periode.
@Component({
  selector: 'app-pdf-dialog',
  imports: [FaIconComponent, Modal, PdfPage, Swipe],
  template: `
    <dialog class="venster" aria-labelledby="pdf-title" [appModal]="isOpen()" (closed)="pdfWindow.close()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="faFileArrowDown" /></span>
        <div class="tekst">
          <h2 id="pdf-title" tabindex="-1">Bewaren als pdf</h2>
          <small role="status" [class.mis]="error()">
            {{ error() || (list().length ? 'Zo ziet je document eruit' : 'Hier is nog niets ingevuld') }}
          </small>
        </div>
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="pdfWindow.close()"><fa-icon [icon]="faXmark" /></button>
      </div>
      <div class="pdfkeuze">
        <button type="button" class="pdfbeeld" aria-label="Volgende bladzijde" [disabled]="pages().length < 2" (click)="turn(1)"
                (appSwipe)="turn($event)">
          @if (pages()[page()]; as marks) {
            <app-pdf-page #sheet [marks]="marks" [palette]="theme.paper()" />
          }
          <small>Bladzijde {{ page() + 1 }} van {{ pages().length || 1 }}</small>
        </button>
        @if (screen.isDesktop() && pages().length > 1) {
          <button type="button" class="rond pdfvorige" aria-label="Vorige bladzijde" (click)="turn(-1)"><fa-icon [icon]="faChevronLeft" /></button>
          <button type="button" class="rond pdfvolgende" aria-label="Volgende bladzijde" (click)="turn(1)"><fa-icon [icon]="faChevronRight" /></button>
        }
        <button type="button" class="detailtegel" [attr.aria-pressed]="!wholeYear()" (click)="choose(false)">
          <fa-icon [icon]="faCalendarDay" />
          <b>Maand</b>
        </button>
        <button type="button" class="detailtegel" [attr.aria-pressed]="wholeYear()" (click)="choose(true)">
          <fa-icon [icon]="faCalendar" />
          <b>Jaar</b>
        </button>
        <div class="donker periodetegel" (appSwipe)="move($event)">
          <button type="button" [attr.aria-label]="wholeYear() ? 'Vorig jaar' : 'Vorige maand'" (click)="move(-1)">
            <fa-icon [icon]="faChevronLeft" />
          </button>
          <span aria-live="polite">
            <b>{{ wholeYear() ? year() : monthText() }}</b>
            <small>{{ wholeYear() ? 'Heel het jaar' : year() }}</small>
          </span>
          <button type="button" [attr.aria-label]="wholeYear() ? 'Volgend jaar' : 'Volgende maand'" (click)="move(1)">
            <fa-icon [icon]="faChevronRight" />
          </button>
        </div>
        @if (screen.isDesktop()) {
          <div class="detailtegel">
            <fa-icon [icon]="faPlus" />
            <small>Inkomsten</small>
            <b>{{ euro(income()) }}</b>
          </div>
          <div class="detailtegel">
            <fa-icon [icon]="faMinus" />
            <small>Uitgaven</small>
            <b>{{ euro(expense()) }}</b>
          </div>
        }
        <div class="detailtegel">
          <fa-icon [icon]="faWallet" />
          <small>{{ balanceName() }}</small>
          <b>{{ euro(income() - expense()) }}</b>
        </div>
      </div>
      <div class="row g-2 venster-voet">
        @if (screen.isDesktop()) {
          <div class="col"><button type="button" class="knop licht" (click)="pdfWindow.close()">Annuleren</button></div>
        }
        <div class="col">
          <button type="button" class="knop framboos" [disabled]="!list().length || !pages().length" (click)="save()">
            <fa-icon [icon]="faFileArrowDown" />
            Pdf bewaren
          </button>
        </div>
      </div>
    </dialog>
  `,
})
export class PdfDialog {
  pdfWindow = inject(PdfWindow);
  private view = inject(View);
  private account = inject(Account);
  private clock = inject(Clock);
  private notices = inject(Notices);
  theme = inject(Theme);
  screen = inject(Screen);
  private sheet = viewChild('sheet', { read: ElementRef });

  faCalendar = faCalendar;
  faCalendarDay = faCalendarDay;
  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;
  faFileArrowDown = faFileArrowDown;
  faMinus = faMinus;
  faPlus = faPlus;
  faWallet = faWallet;
  faXmark = faXmark;

  euro = euro;

  isOpen = this.pdfWindow.isOpen;
  wholeYear = signal(false);
  private month = signal(this.view.month());
  year = computed(() => this.month().slice(0, 4));
  monthText = computed(() => capitalize(monthName(this.month())));
  private period = computed(() => ({ month: this.month(), wholeYear: this.wholeYear() }));
  private chosen = computed(() => (this.wholeYear() ? this.year() : this.month()));
  private name = computed(() => this.view.nameOf(this.period()));
  list = computed(() => this.view.occurrences(this.period()));
  income = computed(() => total(this.list(), 'income'));
  expense = computed(() => total(this.list(), 'expense'));
  balanceName = computed(() => balanceName(this.income() - this.expense(), this.chosen() < this.clock.today().slice(0, this.chosen().length)));
  error = signal('');

  // Het document wordt enkel getekend als de pop-up open staat. De code en de lettertypes worden dan pas opgehaald.
  private pdf = signal<{ drawOverview: typeof drawOverview; toPdf: typeof toPdf } | null>(null);
  pages = computed(() => {
    const pdf = this.pdf();
    if (!this.isOpen() || !pdf) {
      return [];
    }
    return pdf.drawOverview({ period: this.chosen(), name: this.account.name(), list: this.list(), today: this.clock.today() });
  });
  page = linkedSignal({ source: this.pages, computation: () => 0 });   // welke bladzijde je ziet

  constructor() {
    // Begint altijd bij de maand die je bekijkt
    effect(() => {
      if (!this.isOpen()) {
        return;
      }
      this.month.set(untracked(this.view.month));
      this.choose(false);
      this.load();
    });
  }

  private async load() {
    if (untracked(this.pdf)) {
      return;
    }
    try {
      const [overview, file] = await Promise.all([import('../../pdf/overview'), import('../../pdf/file')]);
      this.pdf.set({ drawOverview: overview.drawOverview, toPdf: file.toPdf });
    } catch {
      this.error.set('De pdf kon niet geladen worden');
    }
  }

  choose(wholeYear: boolean) {
    this.wholeYear.set(wholeYear);
    this.error.set('');
  }

  move(count: number) {
    this.month.update((month) => addMonths(month, this.wholeYear() ? count * 12 : count));
    this.error.set('');
  }

  // Na de laatste bladzijde begint het opnieuw
  turn(count: number) {
    const pages = this.pages().length;
    if (pages < 2) {
      return;
    }
    this.page.update((page) => (page + count + pages) % pages);
    slideIn(this.sheet()?.nativeElement, count);
  }

  async save() {
    const name = this.name();
    const pdf = this.pdf();
    const pages = this.pages();
    if (!pdf || !pages.length) {
      return;
    }
    try {
      const result = await saveFile(pdf.toPdf(pages, `${APP_NAME} ${name}`, this.theme.paper()), `${APP_NAME} ${name}.pdf`);
      if (result === 'cancelled') {
        return;
      }
      this.pdfWindow.close();
      if (result === 'saved') {
        this.notices.success('De pdf is klaar', { lines: [`Het overzicht van ${name.toLowerCase()} is bewaard.`] });
      }
    } catch {
      this.error.set('De pdf kon niet bewaard worden');
    }
  }
}
