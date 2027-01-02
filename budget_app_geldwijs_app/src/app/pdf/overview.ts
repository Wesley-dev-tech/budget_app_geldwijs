// Het overzicht van een maand of een jaar, met dezelfde tegels als de tabbladen Maand en Jaar.
// Elk overzicht heeft dezelfde indeling: de totalen, de uitgaven per categorie in 2 kolommen en de verrichtingen in 2 kolommen.
// Past dat niet op 1 blad, dan lopen de verrichtingen gewoon verder op het volgende.
import { Occurrence } from '../models/transaction';
import { APP_NAME } from '../services/brand';
import { capitalize, monthAndYear, monthName, monthOf, monthsOfYear, shortDate } from '../services/dates';
import { euro, plain, signed } from '../services/money';
import { Share, balanceName, breakdown, total } from '../services/totals';
import { Color, Drawing, HEIGHT, Mark, WIDTH, clean, widthOf, wrap } from './drawing';

const LEFT = 44;
const INNER = WIDTH - 2 * LEFT;
const RIGHT = LEFT + INNER;
const BOTTOM = HEIGHT - 62;
const GAP = 14;                                   // tussen 2 tegels
const PAD = 21;                                   // binnen een tegel
const HEAD = 46;                                  // de titel van een tegel
const FOOT = 10;                                  // onder de laatste regel
const LOW = 39;                                   // de regels van een lijst worden nooit lager dan dit
const HALF = (INNER - 2 * PAD - 32) / 2;          // een lijst heeft 2 kolommen
const COLUMNS = [LEFT + PAD, RIGHT - PAD - HALF];
const ICON = 32;
const HIGH = 56;                                  // en nooit hoger
const FEW = 3;                                    // zoveel regels staan er minstens samen op een blad
const LINE = 18;                                  // een extra regel bij een lange omschrijving
const TOP = 40 + 54 + GAP + 52 + GAP;             // onder de titel van het blad

const CATEGORIES = 'Uitgaven per categorie';

export interface OverviewInput {
  period: string;             // JJJJ-MM voor een maand, JJJJ voor een jaar
  name: string;               // van wie het is
  list: Occurrence[];
  today: string;
}

// Een verrichting, met haar omschrijving verdeeld over regels
interface Entry { occurrence: Occurrence; lines: string[] }

export function drawOverview(input: OverviewInput): Mark[][] {
  const { period, list } = input;
  const isYear = period.length === 4;
  const title = isYear ? period : capitalize(monthAndYear(period));
  const paper = new Overview(input.name);
  paper.start(title);
  paper.totals(list, balanceName(total(list, 'income') - total(list, 'expense'), period < input.today.slice(0, period.length)));
  if (isYear) {
    paper.months(period, list);
  }

  const shares = breakdown(list);
  const entries = [...list].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)).map(toEntry);
  if (!entries.length) {
    paper.empty();
  } else if (!paper.fitsOnOne(shares, entries)) {
    paper.categories(title, shares, entries);
    paper.sheets(title, entries);
  }
  paper.finish(input.today.slice(0, 4));
  return paper.pages;
}

const signedAmount = ({ category, amountCents }: Occurrence) => signed(category.typeCode === 'income' ? amountCents : -amountCents);
const toEntry = (occurrence: Occurrence): Entry => ({
  occurrence: occurrence,
  lines: wrap(clean(occurrence.description) || occurrence.category.name, 15, 'strong', HALF - ICON - 24 - widthOf(signedAmount(occurrence), 16, 'title')),
});

const rowsOf = (items: unknown[]) => Math.ceil(items.length / 2);
// Hoeveel hoger elke regel moet zijn voor lange omschrijvingen, links of rechts
function extras(entries: Entry[]): number[] {
  const rows = rowsOf(entries);
  return Array.from({ length: rows }, (_, i) => (Math.max(entries[i].lines.length, entries[i + rows]?.lines.length ?? 1) - 1) * LINE);
}
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const heightOf = (entries: Entry[], row: number) => HEAD + FOOT + rowsOf(entries) * row + sum(extras(entries));

// Hoeveel regels er in deze ruimte passen. Een lijst van n regels toont links de eerste n en rechts de volgende n.
function rowsIn(entries: Entry[], space: number): number {
  let rows = rowsOf(entries);
  while (rows && heightOf(entries.slice(0, 2 * rows), LOW) > space) {
    rows--;
  }
  return rows;
}

class Overview extends Drawing {
  private y = TOP;

  constructor(private name: string) {
    super();
  }

  private get space() {
    return BOTTOM - this.y;
  }

  // Een nieuw blad met de achtergrond en de hoofding van de app
  start(title: string) {
    this.addPage();
    this.box(0, 0, WIDTH, HEIGHT, { color: 'blos' });
    this.circle(WIDTH - 70, 170, 320, 'roos');
    this.circle(-20, HEIGHT - 110, 280, 'roos');
    this.logo(LEFT - 3, 40, 54);
    this.text(APP_NAME, LEFT + 61, 66, { size: 27, font: 'title' });
    this.text('Overzicht van ' + this.name, LEFT + 61, 87, { size: 14 });
    this.y = 40 + 54 + GAP;
    this.glass(52, 26);
    this.text(title, WIDTH / 2, this.y + 33, { size: 20, font: 'title', align: 'center' });
    this.y = TOP;
  }

  finish(year: string) {
    this.pages.forEach((page, i) => {
      this.select(page);
      this.text(`© ${year} ${APP_NAME} · Designed by Wesley Bogaerts`, LEFT, HEIGHT - 30, { size: 12 });
      this.text(`${i + 1} / ${this.pages.length}`, RIGHT, HEIGHT - 30, { size: 12, align: 'right' });
    });
  }

  // Een tegel van glas op de hoogte waar we zijn
  private glass(height: number, radius = 22, x = LEFT, width = INNER, isDark = false) {
    this.shadow(x, this.y, width, height, radius, 14, isDark ? 0.24 : 0.17);
    this.box(x, this.y, width, height, { color: isDark ? 'wijn' : 'wit', radius: radius, alpha: isDark ? 0.91 : 0.76 });
    this.box(x + 0.75, this.y + 0.75, width - 1.5, height - 1.5, { color: 'wit', radius: radius - 0.75, line: 1.5, alpha: isDark ? 0.22 : 0.88 });
  }

  private heading(title: string) {
    this.text(title, LEFT + PAD, this.y + 33, { size: 18, font: 'title' });
  }

  private badge(name: string, x: number, middle: number, size = ICON, isIncome = false) {
    const y = middle - size / 2;
    this.box(x, y, size, size, { color: isIncome ? 'framboos' : 'lijn', radius: size * 0.31, alpha: isIncome ? 1 : 0.7 });
    this.box(x + 0.5, y + 0.5, size - 1, size - 1, { color: 'wit', radius: size * 0.3, line: 1 });
    this.icon(name, x, y, size, size * 0.44, isIncome ? 'wit' : 'wijn');
  }

  // Een balkje dat toont hoe groot iets is tegenover het grootste
  private bar(x: number, middle: number, width: number, height: number, part: number) {
    this.box(x, middle - height / 2, width, height, { color: 'lijn', radius: height / 2 });
    this.box(x, middle - height / 2, Math.max(height, width * part), height, { color: 'wijn', radius: height / 2 });
  }

  totals(list: Occurrence[], leftName: string) {
    const [income, expense] = [total(list, 'income'), total(list, 'expense')];
    const width = (INNER - 2 * GAP) / 3;
    [['Inkomsten', income], ['Uitgaven', expense], [leftName, income - expense]].forEach(([label, cents], i) => {
      const x = LEFT + i * (width + GAP);
      const color: Color = i === 2 ? 'wit' : 'wijn';
      this.glass(82, 22, x, width, i === 2);
      this.text(String(label), x + PAD, this.y + 30, { color: color });
      this.text(euro(Number(cents)), x + PAD, this.y + 59, { size: 24, font: 'title', color: color, max: width - 2 * PAD });
    });
    this.y += 82 + GAP;
  }

  // Zoals op Jaar: per maand wat er over is, met een staaf voor de inkomsten en een voor de uitgaven
  months(year: string, list: Occurrence[]) {
    const months = monthsOfYear(year).map((month) => {
      const ofMonth = list.filter((o) => monthOf(o.date) === month);
      return { name: capitalize(monthName(month)), income: total(ofMonth, 'income'), expense: total(ofMonth, 'expense') };
    });
    const most = Math.max(1, ...months.flatMap(({ income, expense }) => [income, expense]));
    const [gap, height] = [10, 126];
    const width = (INNER - 2 * PAD - 5 * gap) / 6;
    this.glass(HEAD + 2 * height + gap + 20);
    this.heading('Over per maand');
    let right = RIGHT - PAD;
    for (const [label, color] of [['Uitgaven', 'wijn'], ['Inkomsten', 'framboos']] as const) {
      this.text(label, right, this.y + 32, { size: 13.5, align: 'right' });
      right -= widthOf(label, 13.5) + 10;
      this.circle(right, this.y + 27.5, 4, color);
      right -= 16;
    }
    months.forEach(({ name, income, expense }, i) => {
      const x = LEFT + PAD + (i % 6) * (width + gap);
      const top = this.y + HEAD + Math.floor(i / 6) * (height + gap);
      const base = top + height - 12;
      this.shadow(x, top, width, height, 15, 6, 0.1);
      this.box(x, top, width, height, { color: 'wit', radius: 15, alpha: 0.78 });
      this.text(name, x + 12, top + 23, { size: 13.5 });
      this.text((income < expense ? '- ' : '') + plain(income - expense), x + 12, top + 43, { size: 15.5, font: 'title', max: width - 20 });
      this.line(x + 12, base, width - 24, 'roos');
      [[income, 'framboos'], [expense, 'wijn']].forEach(([cents, color], k) => {
        const size = Math.max(2, (Number(cents) / most) * 58);
        if (cents) {
          this.box(x + width / 2 - 27 + k * 30, base - size, 24, size, { color: color as Color, radius: [5, 5, 0, 0] });
        }
      });
    });
    this.y += HEAD + 2 * height + gap + 20 + GAP;
  }

  empty() {
    this.glass(64);
    this.text('Hier is nog niets ingevuld', WIDTH / 2, this.y + 37, { align: 'center' });
  }

  // Alles op 1 blad, als de regels hoog genoeg blijven om vlot te lezen
  fitsOnOne(shares: Share[], entries: Entry[]): boolean {
    const tiles = shares.length ? 2 : 1;
    const row = (this.space - tiles * (HEAD + FOOT) - (tiles - 1) * GAP - sum(extras(entries))) / (rowsOf(shares) + rowsOf(entries));
    if (row < LOW) {
      return false;
    }
    if (shares.length) {
      this.shareColumns(CATEGORIES, shares, shares[0].cents, Math.min(row, 70));
    }
    this.entries('Verrichtingen', entries, Math.min(row, 70));
    return true;
  }

  // De uitgaven per categorie. Eronder beginnen de verrichtingen al, tenzij er daarvoor te weinig plaats is: dan vult deze tegel het blad.
  categories(title: string, shares: Share[], entries: Entry[]) {
    for (let rest = shares; rest.length;) {
      if (rest !== shares) {
        this.start(title);
      }
      const part = rest.slice(0, 2 * Math.floor((this.space - HEAD - FOOT) / LOW));
      rest = rest.slice(part.length);
      const rows = rowsOf(part);
      const below = this.space - HEAD - FOOT - rows * LOW - GAP;
      const row = !rest.length && rowsIn(entries, below) >= FEW ? LOW : Math.min(HIGH, (this.space - HEAD - FOOT) / rows);
      this.shareColumns(part.length + rest.length === shares.length ? CATEGORIES : CATEGORIES + ', vervolg', part, shares[0].cents, row);
    }
  }

  // Een tegel met regels in 2 kolommen, eerst links naar onder en dan rechts
  private columns<T>(title: string, items: T[], heights: number[], draw: (item: T, x: number, top: number, height: number) => void) {
    this.glass(HEAD + FOOT + sum(heights));
    this.heading(title);
    items.forEach((item, i) => {
      const at = i % heights.length;
      const x = COLUMNS[Math.floor(i / heights.length)];
      const top = this.y + HEAD + sum(heights.slice(0, at));
      this.line(x, top, HALF, 'lijn');
      draw(item, x, top, heights[at]);
    });
    this.y += HEAD + FOOT + sum(heights) + GAP;
  }

  private shareColumns(title: string, shares: Share[], most: number, row: number) {
    const amount = Math.max(66, ...shares.map(({ cents }) => widthOf(plain(cents), 16, 'title')));
    const width = HALF - ICON - 12 - amount - 64;
    this.columns(title, shares, Array(rowsOf(shares)).fill(row), ({ category, name, cents, percent }, x, top) => {
      const middle = top + row / 2;
      this.badge(category!.icon, x, middle);
      this.text(name, x + ICON + 12, middle - 0.5, { font: 'strong', max: width });
      this.bar(x + ICON + 12, middle + 10, width, 7, cents / most);
      this.text(plain(cents), x + HALF - 52, middle + 5.8, { size: 16, font: 'title', align: 'right' });
      this.text(percent, x + HALF, middle + 5.3, { size: 14, align: 'right' });
    });
  }

  private entries(title: string, entries: Entry[], row: number) {
    this.columns(title, entries, extras(entries).map((extra) => row + extra), ({ occurrence, lines }, x, top, height) => {
      const { category, date, description } = occurrence;
      const middle = top + height / 2;
      const isIncome = category.typeCode === 'income';
      const first = middle - 2.5 - ((lines.length - 1) * LINE) / 2;
      const day = shortDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
      this.badge(category.icon, x, middle, ICON, isIncome);
      lines.forEach((line, i) => this.text(line, x + ICON + 12, first + i * LINE, { font: 'strong' }));
      this.text(description ? `${day}, ${category.name}` : day, x + ICON + 12, first + (lines.length - 1) * LINE + 17, { size: 12.5, max: HALF - ICON - 24 - widthOf(signedAmount(occurrence), 16, 'title') });
      this.text(signedAmount(occurrence), x + HALF, middle + 5.8, { size: 16, font: 'title', align: 'right', color: isIncome ? 'framboos' : 'wijn' });
    });
  }

  // Alle verrichtingen na elkaar, op zoveel bladen als nodig. Op elk blad zijn de regels even hoog als op het eerste.
  sheets(title: string, entries: Entry[]) {
    let height = HIGH;
    for (let rest = entries; rest.length;) {
      let rows = rowsIn(rest, this.space);
      const all = rowsOf(rest);
      if (rows < Math.min(FEW, all)) {
        this.start(title);
        rows = Math.max(1, rowsIn(rest, this.space));
      }
      // nooit maar een paar regels op het laatste blad
      if (all > rows && all - rows < FEW && rows >= 2 * FEW) {
        rows = all - FEW;
      }
      const part = rest.slice(0, 2 * rows);
      height = Math.min(height, (this.space - HEAD - FOOT - sum(extras(part))) / rows);
      this.entries(rest === entries ? 'Verrichtingen' : 'Verrichtingen, vervolg', part, height);
      rest = rest.slice(part.length);
      if (rest.length) {
        this.start(title);
      }
    }
  }
}
