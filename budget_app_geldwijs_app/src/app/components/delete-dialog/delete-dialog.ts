import { Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowLeft, faTrashCan, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Account } from '../../services/account';
import { messageOf } from '../../services/api';
import { firstError } from '../../services/form-errors';
import { Lock } from '../../services/lock';
import { Notices } from '../../services/notices';
import { Screen } from '../../services/screen';
import { Users } from '../../services/users';
import { Face } from '../face/face';
import { Field } from '../field/field';
import { InfoTile } from '../info-tile/info-tile';
import { PinPad } from '../pin-pad/pin-pad';
import { iconOf } from '../../services/icons';

// Wat er samen met het account verdwijnt
const LOSSES = [
  { own: 'Je gegevens', other: 'Gegevens', text: 'Naam, foto en e-mailadres', icon: 'user' },
  { own: 'Je bedragen', other: 'Bedragen', text: 'Alle inkomsten en uitgaven', icon: 'wallet' },
  { own: 'Je categorieën', other: 'Categorieën', text: 'Alles wat zelf toegevoegd is', icon: 'tags' }
];

// Het venster om een account te verwijderen: dat van jezelf, of als superadmin dat van de gebruiker in het adres
// (gebruikers/:id/verwijderen). Dat gaat altijd in 2 stappen, want er is geen weg terug: bevestigen met het wachtwoord
// of de pincode, en daarna nog eens zeggen dat je zeker bent.
@Component({
  selector: 'app-delete-dialog',
  imports: [Face, FaIconComponent, Field, FormField, InfoTile, Modal, PinPad],
  template: `
    <dialog class="venster" aria-labelledby="delete-title" [appModal]="isOpen()" (closed)="close()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="faTrashCan" /></span>
        <div class="tekst">
          <h2 id="delete-title" tabindex="-1">{{ other() ? other()!.name + ' verwijderen' : 'Account verwijderen' }}</h2>
          <small role="status" [class.mis]="errorMessage()">{{ errorMessage() || warning() }}</small>
        </div>
        @if (id()) {
          <button type="button" class="rond" aria-label="Terug" (click)="cancel()"><fa-icon [icon]="faArrowLeft" /></button>
        }
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="close()"><fa-icon [icon]="faXmark" /></button>
      </div>
      @if (screen.isDesktop()) {
        @if (!withPin()) {
          <div class="donker wietegel">
            <app-face [photo]="other() ? '' : account.avatar()" />
            <span>
              <b>{{ other() ? other()!.name : account.name() }}</b>
              <small>{{ other() ? other()!.email : account.current()?.email }}</small>
            </span>
          </div>
        }
        @for (loss of LOSSES; track loss.icon) {
          <app-info-tile [icon]="loss.icon" [title]="other() ? loss.other : loss.own" [text]="loss.text" />
        }
        @if (!account.canConfirmWithPin()) {
          <app-info-tile icon="exclamation" title="Weg is voorgoed weg" text="Er is geen kopie van" />
        }
      }
      @if (account.canConfirmWithPin()) {
        <div class="bevestigkeuze">
          <div class="wissel" role="group" aria-label="Bevestigen met" [attr.data-stand]="withPin() ? 1 : 0">
            <button type="button" [attr.aria-pressed]="!withPin()" (click)="choose(false)">Wachtwoord</button>
            <button type="button" [attr.aria-pressed]="withPin()" (click)="choose(true)">Pincode</button>
          </div>
        </div>
      }
      @if (withPin()) {
        <div class="pinvak">
          <app-pin-pad [flat]="true" [check]="checkPin" (typed)="errorMessage.set('')">
            @if (!screen.isDesktop()) {
              <span>
                <b>Je pincode</b>
                <small>Om te bevestigen</small>
              </span>
            }
          </app-pin-pad>
        </div>
      } @else {
        <form class="stapvorm" novalidate (submit)="checkPassword($event)" (input)="errorMessage.set('')">
          @if (screen.isDesktop()) {
            <label appField class="rechts" icon="key" label="Je wachtwoord" hint="Zo weten we dat jij het bent" type="password"
                   autocomplete="current-password" [tile]="true" [formField]="deleteForm.password"></label>
            @for (step of steps(); track step.title) {
              <app-info-tile class="rechts" [mark]="'' + ($index + 1)" [title]="step.title" [text]="step.text" />
            }
          } @else {
            <ul class="verdwijnt" aria-label="Dit verdwijnt voorgoed">
              @for (loss of LOSSES; track loss.icon) {
                <li>
                  <span class="vak"><fa-icon [icon]="iconOf(loss.icon)" /></span>
                  <span>
                    <b>{{ other() ? loss.other : loss.own }}</b>
                    <small>{{ loss.text }}</small>
                  </span>
                </li>
              }
            </ul>
            <div class="stapvelden">
              <label appField icon="key" label="Je wachtwoord" type="password" autocomplete="current-password"
                     [formField]="deleteForm.password"></label>
            </div>
          }
          <div class="row g-2 venster-voet">
            <div class="col"><button type="button" class="knop licht" (click)="cancel()">Annuleren</button></div>
            <div class="col"><button type="submit" class="knop framboos" [disabled]="sending()">Verder</button></div>
          </div>
        </form>
      }
      @if (screen.isDesktop() && withPin()) {
        <div class="row g-2 venster-voet alleen-links">
          <div class="col"><button type="button" class="knop licht" (click)="cancel()">Annuleren</button></div>
        </div>
      }
    </dialog>
  `
})
export class DeleteDialog implements OnInit {
  id = input('');   // het id uit de URL; leeg: de gebruiker verwijdert zichzelf

  private router = inject(Router);
  private lock = inject(Lock);
  private users = inject(Users);
  account = inject(Account);
  notices = inject(Notices);
  screen = inject(Screen);
  private pad = viewChild(PinPad);

  faArrowLeft = faArrowLeft;
  faTrashCan = faTrashCan;
  faXmark = faXmark;
  iconOf = iconOf;

  LOSSES = LOSSES;

  // De andere gebruiker, of null als het om het eigen account gaat
  other = computed(() => {
    const user = this.users.find(this.id());
    return user && !this.users.isMe(user) ? user : null;
  });
  warning = computed(() => (!this.other() && this.users.isLastSuperadmin() ? 'Je bent de enige superadmin' : 'Dit kan je niet ongedaan maken'));

  // Hoe het verwijderen verloopt, voor een computer
  steps = computed(() => [
    { title: 'Bevestig dat jij het bent', text: this.account.canConfirmWithPin() ? 'Met je wachtwoord of je pincode' : 'Met je wachtwoord' },
    { title: 'Kies Verder', text: 'Er is dan nog niets gewist' },
    { title: 'Zeg dat je zeker bent', text: 'Pas dan verdwijnt het account' },
    { title: 'Klaar', text: 'Alles is meteen gewist' }
  ]);

  deleteModel = signal({ password: '' });

  deleteForm = form(this.deleteModel, (field) => {
    required(field.password, { message: 'Vul je wachtwoord in' });
    maxLength(field.password, 72);
  });

  withPin = signal(false);   // true: bevestigen met de pincode
  errorMessage = signal('');
  sending = signal(false);   // true zolang we op de server wachten
  removing = signal(false);  // true: er is bevestigd, het account wordt nu verwijderd
  // Onder een melding is het venster even weg
  isOpen = computed(() => this.notices.current() === null && !this.removing());

  // Is het adres rechtstreeks geopend, dan is de lijst er nog niet en weten we niet over wie het gaat
  ngOnInit() {
    if (this.id() && !this.users.find(this.id())) {
      this.router.navigate(['/instellingen/gebruikers']);
    }
  }

  choose(withPin: boolean) {
    this.withPin.set(withPin);
    this.deleteForm().reset({ password: '' });
    this.errorMessage.set('');
  }

  // Een stap terug: naar de gebruiker in de lijst, of naar Instellingen
  cancel() {
    if (this.id()) {
      this.router.navigate(['/instellingen/gebruikers', this.id()]);
    } else {
      this.close();
    }
  }

  close() {
    this.router.navigate(['/instellingen']);
  }

  // ---------- stap 1: het wachtwoord of de pincode ----------
  async checkPassword(event: Event) {
    event.preventDefault();

    if (this.deleteForm().invalid()) {
      this.errorMessage.set(firstError(this.deleteForm));
      return;
    }

    this.sending.set(true);
    this.errorMessage.set('');

    try {
      this.askAgain(await this.account.confirmWithPassword(this.deleteModel().password));
    } catch (error) {
      this.errorMessage.set(messageOf(error));
    }

    this.sending.set(false);
  }

  // Een pijlfunctie als veld: het cijferklavier roept ze op na het laatste cijfer
  checkPin = async (pin: string) => {
    const key = await this.account.confirmWithPin(pin);
    if (key) {
      this.account.update({ failures: 0 });
      this.askAgain(key);
      return;
    }
    const left = this.lock.countFailure();   // na te veel fouten gaat de app op slot
    if (left > 0) {
      this.errorMessage.set(`Verkeerd, nog ${left} ${left === 1 ? 'poging' : 'pogingen'}`);
      this.pad()?.shake();
    }
  };

  // ---------- stap 2: ben je zeker? ----------
  private askAgain(key: string) {
    const other = this.other();
    const what = other ? `Het account van ${other.name} en alle gegevens` : 'Je account en al je gegevens';
    this.notices.ask('Ben je zeker?', { lines: [what, 'worden voorgoed gewist.'] }, 'Ja, verwijderen', () => this.remove(key), () => this.cancel());
  }

  private async remove(key: string) {
    const other = this.other();
    this.removing.set(true);
    try {
      if (other) {
        await this.users.remove(other, key);
        this.router.navigate(['/instellingen/gebruikers']);
        this.notices.success('Gebruiker verwijderd', { lines: [`Alle gegevens van ${other.name} zijn gewist.`] });
      } else {
        await this.lock.deleteAccount(key);
        this.notices.success('Account verwijderd', { lines: ['Al je gegevens zijn gewist.'] });
      }
    } catch (error) {
      this.close();
      this.notices.error('Verwijderen is niet gelukt', { lines: [messageOf(error)] });
    }
  }
}
