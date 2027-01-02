// Wat er op een computer naast de lijst in een pop-up staat: een grafiek, met eronder de categorieen of een paar cijfers.
// Alles wordt berekend uit dezelfde verrichtingen als de lijst zelf.
import { Occurrence } from '../models/transaction';
import { addDays, dayOf, formatDate, monthOf, monthsOfYear, shortDate, weekday, weeksOf } from './dates';
import { euro } from './money';
import { Share } from './totals';

export interface ValueColumn {
  label: string;
  cents: number;
  isMarked: boolean;   // de hoogste, of de dag die je bekijkt
}
export interface Fact {
  icon: string;
  name: string;
  value: string;
}
export interface Insight {
  chart: { title: string; columns: ValueColumn[] };
  shares?: Share[];
  facts?: { title: string; list: Fact[] };
}

const DAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];

const sumOf = (list: Occurrence[]) => list.reduce((sum, occurrence) => sum + occurrence.amountCents, 0);

// Zonder eigen aanduiding is de hoogste staaf gekleurd
function toColumns(parts: { label: string; cents: number }[], marked?: number): ValueColumn[] {
  const highest = Math.max(...parts.map((part) => part.cents));
  const index = marked ?? (highest ? parts.findIndex((part) => part.cents === highest) : -1);
  return parts.map((part, i) => ({ label: part.label, cents: part.cents, isMarked: i === index }));
}

// De maandag van de week waarin deze dag valt
export const mondayOf = (date: string) => addDays(date, -weekday(date));

// Van maandag tot zondag
export function perDay(list: Occurrence[], date: string, marked?: string) {
  const monday = mondayOf(date);
  const parts = DAYS.map((label, i) => ({ label: label, cents: sumOf(list.filter((o) => o.date === addDays(monday, i))) }));
  return toColumns(parts, marked ? weekday(marked) : undefined);
}

export function perWeek(list: Occurrence[], month: string) {
  const weeks = weeksOf(month);
  return toColumns(weeks.map(({ from, to }) => ({
    label: from === to ? `${dayOf(from)}` : `${dayOf(from)}-${dayOf(to)}`, cents: sumOf(list.filter((o) => o.date >= from && o.date <= to))
  })));
}

export function perMonth(list: Occurrence[], year: string) {
  return toColumns(monthsOfYear(year).map((month) => ({
    label: shortDate(month, { month: 'short' }).toLowerCase(), cents: sumOf(list.filter((o) => monthOf(o.date) === month))
  })));
}

// Hoe vaak, hoeveel gemiddeld, het hoogste bedrag en wanneer het laatst was
export function factsOf(list: Occurrence[]): Fact[] {
  const amounts = list.map((o) => o.amountCents);
  const last = list.map((o) => o.date).sort().at(-1);
  return [
    { icon: 'list-ul', name: 'Aantal', value: `${list.length} keer` },
    { icon: 'scale-balanced', name: 'Gemiddeld', value: euro(list.length ? Math.round(sumOf(list) / list.length) : 0) },
    { icon: 'arrow-trend-up', name: 'Hoogste bedrag', value: euro(Math.max(0, ...amounts)) },
    { icon: 'calendar-day', name: 'Laatste keer', value: last ? formatDate(last, { day: 'numeric', month: 'long' }) : 'Nog niet' }
  ];
}

// De uitgaven van een week in cijfers
export function weekFacts(columns: ValueColumn[]): Fact[] {
  const total = columns.reduce((sum, column) => sum + column.cents, 0);
  const highest = Math.max(...columns.map((column) => column.cents));
  const day = columns.findIndex((column) => column.cents === highest);
  const names = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
  return [
    { icon: 'minus', name: 'Uitgaven', value: euro(total) },
    { icon: 'scale-balanced', name: 'Gemiddeld per dag', value: euro(Math.round(total / 7)) },
    { icon: 'arrow-trend-up', name: 'Duurste dag', value: total ? names[day] : 'Nog niet' }
  ];
}
