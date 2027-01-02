import { Service, computed, inject, signal } from '@angular/core';
import { TypeCode } from '../models/category';
import { FrequencyCode, Occurrence } from '../models/transaction';
import { Clock } from './clock';
import { addMonths, formatDate, monthName, monthOf } from './dates';
import { Fact } from './insights';
import { Ledger } from './ledger';
import { euro, plain } from './money';

// Een bedrag dat elke week of elke maand terugkomt, met wat het deze maand samen is
export interface FixedAmount {
  key: string;
  next: Occurrence;       // de keer die je wijzigt als je erop tikt: de volgende, of de laatste als er geen meer komt
  title: string;
  rhythm: string;         // bv. "Elke maand op de 1e"
  cents: number;          // alle keren van deze maand samen
  amount: string;
  note: string;           // bv. "4 x 42,00"
}

// De vaste bedragen die nog niet gestopt zijn
@Service()
export class Fixed {
  private ledger = inject(Ledger);
  private clock = inject(Clock);

  type = signal<TypeCode>('expense');   // wat de pop-up toont
  monthName = computed(() => monthName(this.clock.month()));
  all = computed(() => this.build());
  list = computed(() => this.all().filter((fixed) => fixed.next.category.typeCode === this.type()));
  total = computed(() => this.list().reduce((sum, fixed) => sum + fixed.cents, 0));

  // De lijst in cijfers, voor een computer
  facts = computed<Fact[]>(() => {
    const list = this.list();
    const sum = (frequencyCode: FrequencyCode) => list
      .filter((fixed) => fixed.next.recurrence?.frequencyCode === frequencyCode)
      .reduce((total, fixed) => total + fixed.cents, 0);
    const next = list.map((fixed) => fixed.next.date).filter((date) => date >= this.clock.today()).sort()[0];
    return [
      { icon: 'calendar-week', name: 'Elke week', value: euro(sum('week')) },
      { icon: 'calendar', name: 'Elke maand', value: euro(sum('month')) },
      { icon: 'arrow-trend-up', name: 'Hoogste bedrag', value: euro(Math.max(0, ...list.map((fixed) => fixed.next.amountCents))) },
      { icon: 'calendar-day', name: 'Volgende keer', value: next ? formatDate(next, { day: 'numeric', month: 'long' }) : 'Nog niet' }
    ];
  });

  countOf(type: TypeCode) {
    return this.all().filter((fixed) => fixed.next.category.typeCode === type).length;
  }

  private build(): FixedAmount[] {
    const today = this.clock.today();
    // Een reeks kan in stukken bewaard zijn, als 1 keer apart gewijzigd is (series.ts). Die stukken horen hier samen.
    const series = new Map<string, string[]>();
    for (const { id, categoryId, description, amountCents, date, recurrence } of this.ledger.data().transactions) {
      if (!recurrence) {
        continue;
      }
      const day = recurrence.dayOfMonth ?? formatDate(date, { weekday: 'long' });
      const key = [categoryId, description, amountCents, recurrence.frequencyCode, day].join('|');
      series.set(key, [...(series.get(key) ?? []), id]);
    }
    return [...series]
      .filter(([, ids]) => ids.some((id) => (this.ledger.transaction(id)!.recurrence!.endDate ?? today) >= today))
      .map(([key, ids]) => this.toFixed(key, ids, today))
      .filter((fixed) => fixed !== null)
      .sort((a, b) => a.first.localeCompare(b.first) || a.fixed.title.localeCompare(b.fixed.title, 'nl'))
      .map(({ fixed }) => fixed);
  }

  private toFixed(key: string, ids: string[], today: string) {
    const now = this.timesIn(this.clock.month(), ids);
    const next = this.nextTime(ids, today) ?? now.at(-1);
    // er komt niets meer en deze maand was er ook niets
    if (!next) {
      return null;
    }
    const { amountCents, category, description, recurrence } = next;
    const rule = recurrence!;
    const short = (date: string) => formatDate(date, { day: 'numeric', month: 'short' }).replace('.', '');
    const end = this.lastDay(ids);
    const note = now.length > 1 ? `${now.length} x ${plain(amountCents)}` : !now.length ? `vanaf ${short(next.date)}` : end ? `tot ${short(end)}` : '';
    const cents = now.length * amountCents;
    const fixed: FixedAmount = {
      key: key, next: next, cents: cents, note: note,
      title: description || category.name,
      rhythm: rule.frequencyCode === 'week' ? `Elke week op ${formatDate(next.date, { weekday: 'long' })}` : `Elke maand op de ${rule.dayOfMonth}e`,
      amount: `${category.typeCode === 'income' ? '+' : '-'} ${plain(cents || amountCents)}`,
    };
    return { fixed: fixed, first: now[0]?.date ?? next.date };
  }

  private timesIn(month: string, ids: string[]) {
    return this.ledger.occurrencesOf(month).filter((o) => ids.includes(o.id)).sort((a, b) => a.date.localeCompare(b.date));
  }

  // De eerstvolgende keer, vandaag inbegrepen
  private nextTime(ids: string[], today: string) {
    const starts = ids.map((id) => monthOf(this.ledger.transaction(id)!.date));
    // Ze valt deze maand of de volgende, of in de maand waarin een stuk van de reeks begint
    const months = [...new Set([monthOf(today), addMonths(monthOf(today), 1), ...starts])].sort();
    return months.flatMap((month) => this.timesIn(month, ids)).find((o) => o.date >= today);
  }

  // Loopt een van de stukken door, dan is er geen laatste dag
  private lastDay(ids: string[]) {
    const ends = ids.map((id) => this.ledger.transaction(id)!.recurrence!.endDate);
    return ends.includes(null) ? null : ends.sort().at(-1)!;
  }
}
