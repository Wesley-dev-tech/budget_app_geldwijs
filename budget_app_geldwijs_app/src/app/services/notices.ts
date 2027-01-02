import { Service, signal } from '@angular/core';

// Op een computer is er plaats voor meer: een kop boven de melding, 1 zin en 3 tegels eronder
export interface WideNotice {
  icon: string;
  title: string;
  subtitle: string;
  line: string;
  tiles: { icon: string; title: string; text: string }[];
}

// De tekst onder de titel: elke zin op een eigen regel, met eventueel een bedrag in het groot erboven
export interface NoticeText {
  amount?: string;
  lines: string[];
  wide?: WideNotice;   // op een computer in plaats van de zinnen
}

export interface Notice {
  title: string;
  text: NoticeText;
  icon: string;
  cancel: { label: string; run: () => void } | null;   // de linkse knop, bv. Ongedaan maken
  confirm: { label: string; run: () => void };          // de rechtse knop
}

const nothing = () => {};

// De melding in het midden van het scherm: overal in de app hetzelfde venster. Ze blijft staan tot je op een knop tikt.
@Service()
export class Notices {
  current = signal<Notice | null>(null);

  success(title: string, text: NoticeText, undo?: () => void) {
    this.current.set({
      title: title, text: text, icon: 'check', confirm: { label: 'Oké', run: nothing },
      cancel: undo ? { label: 'Ongedaan maken', run: undo } : null,
    });
  }

  error(title: string, text: NoticeText) {
    this.current.set({ title: title, text: text, icon: 'exclamation', confirm: { label: 'Oké', run: nothing }, cancel: null });
  }

  ask(title: string, text: NoticeText, label: string, run: () => void, cancel = nothing) {
    this.current.set({ title: title, text: text, icon: 'exclamation', confirm: { label: label, run: run }, cancel: { label: 'Annuleren', run: cancel } });
  }

  close() {
    this.current.set(null);
  }
}
