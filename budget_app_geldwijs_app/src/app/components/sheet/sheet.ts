import { Component, ElementRef, afterRenderEffect, inject, untracked, viewChild } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight, faMinus, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { ScrollHint } from '../../directives/scroll-hint';
import { Swipe, slideIn } from '../../directives/swipe';
import { Category } from '../../models/category';
import { Occurrence } from '../../models/transaction';
import { Draft } from '../../services/draft';
import { Ledger } from '../../services/ledger';
import { Screen } from '../../services/screen';
import { SheetButton, Sheets } from '../../services/sheets';
import { FactList } from '../fact-list/fact-list';
import { ShareBars } from '../share-bars/share-bars';
import { ShareList } from '../share-list/share-list';
import { TransactionGroups } from '../transaction-groups/transaction-groups';
import { ValueChart } from '../value-chart/value-chart';
import { iconOf } from '../../services/icons';

// De pop-up met details. Wat erin staat, bepaalt services/sheets.ts.
@Component({
  selector: 'app-sheet',
  imports: [FaIconComponent, FactList, Modal, ScrollHint, ShareBars, ShareList, Swipe, TransactionGroups, ValueChart],
  template: `
    <dialog class="venster blad" aria-labelledby="sheet-title" [appModal]="sheets.isOpen()" (closed)="sheets.close()"
            (appSwipe)="step($event)">
      @if (sheets.content(); as sheet) {
        <div class="venster-kop">
          @if (sheets.hasPrevious()) {
            <button type="button" class="rond" aria-label="Terug naar het vorige venster" (click)="sheets.back()">
              <fa-icon [icon]="faChevronLeft" />
            </button>
          } @else {
            <span class="vak" [class.in]="sheet.type === 'income'"><fa-icon [icon]="iconOf(sheet.icon)" /></span>
          }
          <div class="tekst">
            <h2 id="sheet-title" tabindex="-1">{{ sheet.title }}</h2>
            <small>{{ sheet.subtitle }}</small>
          </div>
          @if (sheet.step; as step) {
            <span class="bladstap">
              <button type="button" class="rond" [attr.aria-label]="'Vorige ' + step.name" (click)="this.step(-1)">
                <fa-icon [icon]="faChevronLeft" />
              </button>
              <button type="button" class="rond" [attr.aria-label]="'Volgende ' + step.name" (click)="this.step(1)">
                <fa-icon [icon]="faChevronRight" />
              </button>
            </span>
          }
          <button type="button" class="rond sluit" aria-label="Sluiten" (click)="sheets.close()"><fa-icon [icon]="faXmark" /></button>
        </div>
        <div class="blad-lijst" appScrollHint #list>
          @if (sheet.shares?.length) {
            <app-share-list [shares]="sheet.shares!" (chosen)="openCategory($event)" />
          } @else if (sheet.groups?.length) {
            <app-transaction-groups [groups]="sheet.groups!" (chosen)="edit($event)" />
          } @else {
            <p>{{ sheet.empty }}</p>
          }
        </div>
        <div class="venster-som">
          <span>Totaal</span>
          <strong>{{ sheet.total }}</strong>
        </div>
        @if (screen.isDesktop()) {
          <app-value-chart [title]="sheet.insight.chart.title" [columns]="sheet.insight.chart.columns" />
          @if (sheet.insight.shares; as shares) {
            <app-share-bars class="tweede" [shares]="shares" />
          } @else if (sheet.insight.facts; as facts) {
            <app-fact-list class="tweede" [title]="facts.title" [facts]="facts.list" />
          }
        }
        <div class="row g-2 venster-voet">
          @for (button of sheet.buttons; track button.type) {
            <div class="col">
              <button type="button" class="knop" [class]="button.type === 'income' ? 'framboos' : 'wijn'" [disabled]="!ledger.isReady()"
                      (click)="add(button)">
                <fa-icon [icon]="button.type === 'income' || button.label === 'Toevoegen' ? faPlus : faMinus" />
                {{ labelOf(button) }}
              </button>
            </div>
          }
        </div>
      }
    </dialog>
  `,
})
export class Sheet {
  sheets = inject(Sheets);
  ledger = inject(Ledger);
  screen = inject(Screen);
  private draft = inject(Draft);
  private list = viewChild<ElementRef<HTMLElement>>('list');

  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;
  faMinus = faMinus;
  faPlus = faPlus;
  faXmark = faXmark;
  iconOf = iconOf;

  constructor() {
    // Een andere pop-up begint bovenaan. Kom je terug, dan sta je weer waar je was.
    afterRenderEffect(() => {
      if (!this.sheets.current()) {
        return;
      }
      const list = this.list()?.nativeElement;
      if (list) {
        list.scrollTop = untracked(this.sheets.scroll);
      }
    });
  }

  // Op een computer is er plaats om te zeggen wat je toevoegt
  labelOf(button: SheetButton) {
    if (this.screen.isDesktop() && button.label === 'Toevoegen') {
      return button.type === 'income' ? 'Inkomsten toevoegen' : 'Uitgaven toevoegen';
    }
    return button.label;
  }

  private remember() {
    this.sheets.rememberScroll(this.list()?.nativeElement.scrollTop ?? 0);
  }

  step(count: number) {
    const step = this.sheets.content()?.step;
    if (!step) {
      return;
    }
    step.go(count);
    const list = this.list()?.nativeElement;
    if (list) {
      list.scrollTop = 0;
    }
    slideIn(list, count);
  }

  openCategory(category: Category) {
    this.remember();
    this.sheets.openCategory(category, this.sheets.content()!.period!);
  }

  edit(occurrence: Occurrence) {
    this.remember();
    this.draft.open(occurrence.category.typeCode, occurrence);
  }

  add(button: SheetButton) {
    this.remember();
    this.draft.open(button.type, null, button.prefill);
  }
}
