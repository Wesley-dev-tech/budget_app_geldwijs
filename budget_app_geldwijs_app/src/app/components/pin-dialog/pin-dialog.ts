import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faClock, faLock, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Account } from '../../services/account';
import { Lock, PIN_LENGTH } from '../../services/lock';
import { Notices } from '../../services/notices';
import { Screen } from '../../services/screen';
import { matches } from '../../services/secret';
import { InfoTile } from '../info-tile/info-tile';
import { PinPad } from '../pin-pad/pin-pad';

type Step = 'current' | 'new' | 'again';
const TEXTS: Record<Step, string> = {
  current: 'Om zeker te zijn dat jij het bent', new: `Kies ${PIN_LENGTH} cijfers`, again: `Dezelfde ${PIN_LENGTH} cijfers ter controle`
};
const TITLES: Record<Step, string> = { current: 'Huidige pincode', new: 'Nieuwe pincode', again: 'Nog een keer' };

// Het venster om een nieuwe pincode te kiezen: eerst de huidige, dan twee keer de nieuwe.
// Onderaan staat het automatisch vergrendelen.
@Component({
  selector: 'app-pin-dialog',
  imports: [FaIconComponent, InfoTile, Modal, PinPad],
  template: `
    <dialog class="venster" aria-labelledby="pin-title" [appModal]="notices.current() === null" (closed)="close()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="faLock" /></span>
        <div class="tekst">
          <h2 id="pin-title" tabindex="-1">Pincode</h2>
          <small role="status" [class.mis]="errorMessage()">{{ errorMessage() || subtitle() }}</small>
        </div>
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="close()"><fa-icon [icon]="faXmark" /></button>
      </div>
      <div class="pinvak">
        <app-pin-pad [flat]="true" [check]="check" (typed)="errorMessage.set('')">
          @if (!screen.isDesktop()) {
            <span><b aria-live="polite">{{ TITLES[step()] }}</b><small>Stap {{ number() }} van {{ steps.length }}</small></span>
          }
        </app-pin-pad>
        @if (screen.isDesktop()) {
          @for (name of steps; track name) {
            <app-info-tile [class.actief]="name === step()" [attr.aria-current]="name === step() ? 'step' : null" [mark]="'' + ($index + 1)"
                           [title]="TITLES[name]" [text]="textOf(name)" />
          }
          @if (steps.length < 3) {
            <app-info-tile icon="life-ring" title="Later vergeten?" text="Dan open je met je wachtwoord" />
          }
        }
        <button type="button" class="keuzerij" role="switch" [attr.aria-checked]="autoLock()" (click)="toggleAutoLock()">
          <span class="vak"><fa-icon [icon]="faClock" /></span>
          <span><b>Automatisch vergrendelen</b><small>Na 1 minuut buiten de app</small></span>
          <span class="schakel"></span>
        </button>
      </div>
      @if (screen.isDesktop()) {
        <div class="row g-2 venster-voet alleen-links">
          <div class="col"><button type="button" class="knop licht" (click)="close()">Annuleren</button></div>
        </div>
      }
    </dialog>
  `
})
export class PinDialog {
  private router = inject(Router);
  private account = inject(Account);
  private lock = inject(Lock);
  notices = inject(Notices);
  screen = inject(Screen);
  private pad = viewChild.required(PinPad);

  faClock = faClock;
  faLock = faLock;
  faXmark = faXmark;

  TITLES = TITLES;


  // Wie enkel Face ID gebruikt, heeft nog geen huidige pincode
  steps: Step[] = this.lock.hasPin() ? ['current', 'new', 'again'] : ['new', 'again'];
  step = signal<Step>(this.steps[0]);
  number = computed(() => this.steps.indexOf(this.step()) + 1);
  subtitle = computed(() => {
    if (this.screen.isDesktop()) {
      return `Stap ${this.number()} van ${this.steps.length}`;
    }
    return this.step() === 'current' ? `Een nieuwe in ${this.steps.length} stappen` : `Kies ${PIN_LENGTH} cijfers`;
  });
  autoLock = computed(() => !!this.account.current()?.autoLock);
  errorMessage = signal('');

  private previous = '';   // de huidige pincode, na de eerste stap
  private chosen = '';     // de nieuwe, na de tweede stap

  textOf(step: Step) {
    return step === 'new' && this.steps.length === 3 ? `${PIN_LENGTH} cijfers, een andere dan nu` : TEXTS[step];
  }

  close() {
    this.router.navigate(['/instellingen']);
  }

  toggleAutoLock() {
    this.account.update({ autoLock: !this.autoLock() });
  }

  // Een pijlfunctie als veld: het cijferklavier roept ze op na het laatste cijfer van elke stap
  check = async (pin: string) => {
    const current = this.account.current()?.pin ?? null;

    if (this.step() === 'current') {
      if (await matches(pin, current)) {
        this.account.update({ failures: 0 });
        this.previous = pin;
        this.step.set('new');
        return;
      }
      const left = this.lock.countFailure();   // na te veel fouten gaat de app op slot
      if (left > 0) {
        this.refuse(`Verkeerd, nog ${left} ${left === 1 ? 'poging' : 'pogingen'}`);
      }
      return;
    }

    if (this.step() === 'new') {
      if (await matches(pin, current)) {
        this.refuse('Kies een andere dan je huidige');
        return;
      }
      this.chosen = pin;
      this.step.set('again');
      return;
    }

    if (pin !== this.chosen) {
      this.step.set('new');
      this.refuse('Niet gelijk, kies opnieuw');
      return;
    }
    await this.account.setPin(pin, this.previous);
    this.close();
    this.notices.success('Pincode bewaard', { lines: ['Gebruik voortaan je nieuwe pincode.'] });
  };

  private refuse(message: string) {
    this.errorMessage.set(message);
    this.pad().shake();
  }
}
