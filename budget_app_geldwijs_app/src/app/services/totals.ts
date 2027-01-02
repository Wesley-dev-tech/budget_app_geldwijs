// Sommen en verdelingen van een lijst verrichtingen. Niets hiervan wordt bewaard: het wordt altijd opnieuw berekend.
import { Category, TypeCode } from '../models/category';
import { Occurrence } from '../models/transaction';
import { percent } from './money';

export const ofType = (list: Occurrence[], type: TypeCode) => list.filter((o) => o.category.typeCode === type);
export const total = (list: Occurrence[], type: TypeCode) => ofType(list, type).reduce((sum, o) => sum + o.amountCents, 0);
export const balance = (list: Occurrence[]) => total(list, 'income') - total(list, 'expense');
// Hoe het verschil heet: van een periode die voorbij is, is het geen "nog" meer
export const balanceName = (cents: number, isPast: boolean) => (cents < 0 ? 'Tekort' : isPast ? 'Over' : 'Nog over');
export const newestFirst = (list: Occurrence[]) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));

// Het deel van 1 categorie in de uitgaven. category is null bij "Andere", het restje samen.
export interface Share {
  category: Category | null;
  name: string;
  cents: number;
  percent: string;
}

// De uitgaven per categorie, grootste eerst
export function breakdown(list: Occurrence[]): Share[] {
  const expenses = ofType(list, 'expense');
  const sum = expenses.reduce((t, o) => t + o.amountCents, 0);
  const perCategory = new Map<Category, number>();
  for (const o of expenses) {
    perCategory.set(o.category, (perCategory.get(o.category) ?? 0) + o.amountCents);
  }
  return [...perCategory]
    .sort((a, b) => b[1] - a[1])
    .map(([category, cents]) => ({ category: category, name: category.name, cents: cents, percent: percent((cents / sum) * 100) }));
}

// Voor een kleine tegel: hoogstens een paar delen. Zijn er meer categorieen, dan de grootste en de rest samen.
export function largestAndRest(list: Occurrence[], count = 4): Share[] {
  const all = breakdown(list);
  if (all.length <= count) {
    return all;
  }
  const shares = all.slice(0, count - 1);
  const sum = all.reduce((t, s) => t + s.cents, 0);
  const cents = all.slice(count - 1).reduce((t, s) => t + s.cents, 0);
  // Het restje is 100 min de andere, zo is het samen altijd 100 %
  const rest = (cents / sum) * 100 > 1 ? 100 - shares.reduce((t, s) => t + Math.round((s.cents / sum) * 100), 0) : 0.5;
  return [...shares, { category: null, name: `Andere (${all.length - count + 1})`, cents: cents, percent: percent(rest) }];
}
