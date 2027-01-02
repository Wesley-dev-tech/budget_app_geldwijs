import { Service, computed, inject, signal } from '@angular/core';
import { Category, TypeCode } from '../models/category';
import { Occurrence } from '../models/transaction';
import { Clock } from './clock';
import { addDays, addMonths, capitalize, dayOf, formatDate, weekNumber, weeksOf } from './dates';
import { Prefill } from './draft';
import { Group, byDay, byMonth, byType } from './groups';
import { Insight, factsOf, mondayOf, perDay, perMonth, perWeek, weekFacts } from './insights';
import { Ledger } from './ledger';
import { euro } from './money';
import { Notices } from './notices';
import { Screen } from './screen';
import { Share, balance, breakdown, largestAndRest, newestFirst, ofType, total } from './totals';
import { Period, View } from './view';

export interface SheetButton {
  type: TypeCode;
  label: string;
  prefill?: Prefill;
}
// Wat er in een pop-up staat: groepen met bedragen, of de verdeling per categorie
export interface SheetContent {
  icon: string;
  type?: TypeCode;
  title: string;
  subtitle: string;
  total: string;
  empty: string;
  groups?: Group[];
  shares?: Share[];
  period?: Period;
  step?: { name: string; go: (count: number) => void };   // naar de vorige of volgende dag of week
  buttons: SheetButton[];
  insight: Insight;   // op een computer staat dit naast de lijst
}
interface Sheet {
  build: () => SheetContent;   // telkens opnieuw berekend, zodat de pop-up altijd klopt na een wijziging
  scroll: number;
}

const PAGES = ['/home', '/maand', '/jaar'];   // de pagina's met pop-ups

// De pop-ups met details. Open je er een vanuit een andere, dan kan je terug: ze staan op een stapel.
@Service()
export class Sheets {
  private ledger = inject(Ledger);
  private clock = inject(Clock);
  private view = inject(View);
  private notices = inject(Notices);
  private screen = inject(Screen);

  // Op een formulier of onder een melding zijn de pop-ups even weg. Daarna staan ze er weer.
  private stack = signal<Sheet[]>([]);
  private visible = computed(() => (PAGES.includes(this.view.url()) && this.notices.current() === null ? this.stack() : []));
  isOpen = computed(() => this.visible().length > 0);
  hasPrevious = computed(() => this.visible().length > 1);
  content = computed(() => this.visible().at(-1)?.build() ?? null);
  current = computed(() => this.visible().at(-1)?.build ?? null);   // verandert enkel bij een andere pop-up
  scroll = computed(() => this.visible().at(-1)?.scroll ?? 0);

  rememberScroll(scroll: number) {
    this.stack.update((stack) => stack.map((s, i) => (i === stack.length - 1 ? { ...s, scroll: scroll } : s)));
  }

  close() {
    this.stack.set([]);
  }

  back() {
    this.stack.update((stack) => stack.slice(0, -1));
  }

  private show(build: () => SheetContent) {
    this.stack.update((stack) => [...stack, { build: build, scroll: 0 }]);
  }

  // "Elke week" staat er niet bij vanaf Home
  private get rhythm() {
    return this.view.url() !== '/home';
  }

  private groups(list: Occurrence[], period: Period, category = false) {
    const newest = newestFirst(list);
    return period.wholeYear ? byMonth(newest, { category: category, rhythm: this.rhythm }) : byDay(newest, this.clock.today(), { category: category, rhythm: this.rhythm });
  }

  // De grafiek bij een maand staat per week, die bij een jaar per maand
  private chart(list: Occurrence[], period: Period) {
    return period.wholeYear
      ? { title: 'Per maand', columns: perMonth(list, period.month.slice(0, 4)) }
      : { title: 'Per week', columns: perWeek(list, period.month) };
  }

  openCategory(category: Category, period: Period) {
    this.show(() => {
      const list = this.view.occurrences(period);
      const mine = list.filter((o) => o.categoryId === category.id);
      const now = this.ledger.category(category.id) ?? category;
      const share = breakdown(list).find((s) => s.category?.id === category.id);
      return {
        icon: now.icon, title: now.name, subtitle: this.view.nameOf(period) + (share ? ', ' + share.percent : ''), total: euro(share?.cents ?? 0),
        empty: 'Geen uitgaven in deze categorie.', groups: this.groups(mine, period),
        buttons: [{ type: 'expense', label: 'Toevoegen', prefill: now.archived ? {} : { categoryId: category.id } }],
        insight: { chart: this.chart(mine, period), facts: { title: 'In cijfers', list: factsOf(mine) } },
      };
    });
  }

  openAllCategories(period: Period) {
    this.show(() => {
      const expenses = ofType(this.view.occurrences(period), 'expense');
      const shares = breakdown(expenses);
      const count = `${shares.length} ${shares.length === 1 ? 'categorie' : 'categorieën'}`;
      return {
        icon: 'chart-pie', title: 'Waar gaat het geld naar?', subtitle: `${this.view.nameOf(period)}, ${count}`, total: euro(shares.reduce((t, s) => t + s.cents, 0)),
        empty: 'Nog geen uitgaven.', shares: shares, period: period, buttons: [{ type: 'expense', label: 'Toevoegen' }],
        insight: { chart: this.chart(expenses, period), facts: { title: 'In cijfers', list: factsOf(expenses) } },
      };
    });
  }

  openMonth(month: string) {
    const period = { month: month, wholeYear: false };
    this.show(() => {
      const list = this.view.occurrences(period);
      return {
        icon: 'list-ul', title: 'Alle verrichtingen', subtitle: `${this.view.nameOf(period)}, ${list.length} in totaal`, total: euro(balance(list)),
        empty: 'Nog niets deze maand.', groups: this.groups(list, period, true),
        buttons: [{ type: 'income', label: 'Inkomsten' }, { type: 'expense', label: 'Uitgaven' }],
        insight: { chart: { title: 'Uitgaven per week', columns: perWeek(ofType(list, 'expense'), month) }, shares: largestAndRest(list, 4) },
      };
    });
  }

  openType(type: TypeCode, period: Period) {
    const name = type === 'income' ? 'Inkomsten' : 'Uitgaven';
    this.show(() => {
      const list = ofType(this.view.occurrences(period), type);
      return {
        icon: type === 'income' ? 'plus' : 'minus', type: type, title: name, subtitle: this.view.nameOf(period), total: euro(total(list, type)),
        empty: `Nog geen ${name.toLowerCase()}.`, groups: this.groups(list, period, true), buttons: [{ type: type, label: 'Toevoegen' }],
        insight: type === 'expense'
          ? { chart: this.chart(list, period), shares: largestAndRest(list, 6) }
          : { chart: this.chart(list, period), facts: { title: 'In cijfers', list: factsOf(list) } },
      };
    });
  }

  openDay(date: string) {
    const day = signal(date);
    this.show(() => {
      const list = this.ledger.occurrencesOf(day().slice(0, 7)).filter((o) => o.date === day());
      const columns = perDay(this.wholeWeek(day()), day(), day());
      return {
        icon: 'calendar-day', title: capitalize(formatDate(day(), { weekday: 'long' })), subtitle: formatDate(day(), { day: 'numeric', month: 'long', year: 'numeric' }),
        total: euro(balance(list)), empty: 'Niets op deze dag.', groups: byType(newestFirst(list), { rhythm: this.rhythm }),
        step: { name: 'dag', go: (count) => day.update((d) => addDays(d, count)) },
        buttons: [{ type: 'income', label: 'Inkomsten', prefill: { date: day() } }, { type: 'expense', label: 'Uitgaven', prefill: { date: day() } }],
        insight: { chart: { title: `Uitgaven in week ${weekNumber(day())}`, columns: columns }, facts: { title: 'Die week in cijfers', list: weekFacts(columns) } },
      };
    });
  }

  // De uitgaven van 1 week van een maand
  openWeek(month: string, index: number) {
    const at = signal({ month: month, index: index });
    const go = (count: number) => at.update(({ month, index }) => {
      const next = index + count;
      if (next < 0) {
        return { month: addMonths(month, -1), index: weeksOf(addMonths(month, -1)).length - 1 };
      }
      return next < weeksOf(month).length ? { month: month, index: next } : { month: addMonths(month, 1), index: 0 };
    });
    this.show(() => {
      const { from, to } = weeksOf(at().month)[at().index];
      const list = this.weekExpenses(from, to);
      const long = (date: string) => formatDate(date, { day: 'numeric', month: 'long', year: this.screen.isDesktop() ? 'numeric' : undefined });
      const today = this.clock.today();
      return {
        icon: 'calendar-week', title: `Week ${weekNumber(from)}`, subtitle: from === to ? long(from) : `${dayOf(from)} tot ${long(to)}`, total: euro(total(list, 'expense')),
        empty: 'Geen uitgaven in deze week.', groups: byDay(newestFirst(list), today, { category: true, rhythm: this.rhythm }), step: { name: 'week', go: go },
        buttons: [{ type: 'expense', label: 'Toevoegen', prefill: { date: today >= from && today <= to ? today : from } }],
        insight: { chart: { title: 'Per dag', columns: perDay(list, from) }, shares: largestAndRest(list, 6) },
      };
    });
  }

  weekExpenses(from: string, to: string) {
    return ofType(this.ledger.occurrencesOf(from.slice(0, 7)), 'expense').filter((o) => o.date >= from && o.date <= to);
  }

  // De uitgaven van maandag tot zondag, ook als er tussenin een nieuwe maand begint
  private wholeWeek(date: string) {
    const from = mondayOf(date);
    const to = addDays(from, 6);
    const months = [...new Set([from.slice(0, 7), to.slice(0, 7)])];
    return ofType(months.flatMap((month) => this.ledger.occurrencesOf(month)), 'expense').filter((o) => o.date >= from && o.date <= to);
  }

  // Wat er dit jaar al gespaard is, tot en met vandaag
  savings(): Occurrence[] {
    const today = this.clock.today();
    return this.ledger.occurrencesOfYear(today.slice(0, 4)).filter((o) => o.category.isSavings && o.date <= today);
  }

  openSavings() {
    this.show(() => {
      const list = this.savings();
      const category = this.ledger.data().categories.find((c) => c.isSavings);
      return {
        icon: 'piggy-bank', title: 'Gespaard', subtitle: `In ${this.clock.today().slice(0, 4)}, tot vandaag`, total: euro(total(list, 'expense')),
        empty: 'Dit jaar nog niets gespaard. Zet een bedrag bij de categorie Sparen.', groups: byMonth(newestFirst(list), { withoutSign: true, rhythm: this.rhythm }),
        buttons: [{ type: 'expense', label: 'Toevoegen', prefill: { categoryId: category?.id } }],
        insight: {
          chart: { title: 'Per maand', columns: perMonth(list, this.clock.today().slice(0, 4)) }, facts: { title: 'In cijfers', list: factsOf(list) }
        },
      };
    });
  }
}
