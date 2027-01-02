import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronRight, faFaceSmile, faLock, faRightFromBracket, faTrashCan, faUsers } from '@fortawesome/free-solid-svg-icons';
import { Face } from '../../components/face/face';
import { SettingsBoard } from '../../components/settings-board/settings-board';
import { DEMO } from '../../platform/platform';
import { TypeCode } from '../../models/category';
import { Account } from '../../services/account';
import { messageOf } from '../../services/api';
import { APP_NAME } from '../../services/brand';
import { FaceId } from '../../services/face-id';
import { Fixed } from '../../services/fixed';
import { Ledger } from '../../services/ledger';
import { Lock, PIN_LENGTH } from '../../services/lock';
import { Notices } from '../../services/notices';
import { Screen } from '../../services/screen';
import { iconOf } from '../../services/icons';

// De melding bij Afmelden op een computer
const SIGN_OUT = {
  icon: 'right-from-bracket', title: 'Afmelden', line: 'Je kan op elk moment opnieuw aanmelden.',
  tiles: [
    { icon: 'mobile-screen-button', title: 'Dit toestel', text: 'Je gegevens worden gewist' },
    { icon: 'cloud', title: 'Online', text: 'Alles blijft bewaard' },
    { icon: 'key', title: 'Aanmelden', text: 'Met je wachtwoord' }
  ]
};

interface Tile {
  icon: string;
  name: string;
  detail: string;
  label: string;       // voor wie het scherm laat voorlezen
  link: string;
}

// Instellingen: bovenaan de gebruiker, daaronder tegels van dezelfde grootte, en onderaan het account verwijderen.
// Een superadmin ziet daar de gebruikers. Zijn eigen account verwijdert hij via zijn naam in die lijst.
// Op een computer staat alles in 3 kaders (components/settings-board).
@Component({
  selector: 'app-settings',
  imports: [FaIconComponent, Face, RouterLink, RouterOutlet, SettingsBoard],
  host: { style: 'display: contents' },
  template: `
    @if (screen.isDesktop()) {
      <app-settings-board class="scherm" (pin)="togglePin()" (face)="toggleFaceId()" (signOut)="askSignOut()" />
    } @else {
      <div class="scherm instellingen">
        <button type="button" class="donker profieltegel" aria-label="Mijn gegevens" routerLink="/instellingen/gegevens">
          <app-face [photo]="account.avatar()" />
          <span>
            <b>{{ account.name() }}</b>
            <small>{{ account.current()?.email }}</small>
          </span>
          <fa-icon [icon]="faChevronRight" />
        </button>
        <div class="insteltegels">
          <button type="button" class="insteltegel glas" role="switch" aria-label="Openen met een pincode" [attr.aria-checked]="lock.hasPin()"
                  (click)="togglePin()">
            <span class="vak"><fa-icon [icon]="faLock" /></span>
            <span class="schakel"></span>
            <span class="tekst">
              <b>Pincode</b>
              <small>{{ PIN_LENGTH }} cijfers</small>
            </span>
          </button>
          <button type="button" class="insteltegel glas" role="switch" aria-label="Openen met Face ID" [attr.aria-checked]="lock.hasFaceId()"
                  [disabled]="!faceId.available()" (click)="toggleFaceId()">
            <span class="vak"><fa-icon [icon]="faFaceSmile" /></span>
            <span class="schakel"></span>
            <span class="tekst">
              <b>Face ID</b>
              <small>{{ faceId.available() ? 'Met je gezicht' : 'Niet in deze weergave' }}</small>
            </span>
          </button>
          @for (tile of tiles(); track tile.name) {
            <button type="button" class="insteltegel glas" [attr.aria-label]="tile.label" [routerLink]="tile.link">
              <span class="vak"><fa-icon [icon]="iconOf(tile.icon)" /></span>
              <fa-icon class="pijltje" [icon]="faChevronRight" />
              <span class="tekst">
                <b>{{ tile.name }}</b>
                <small>{{ tile.detail }}</small>
              </span>
            </button>
          }
          <button type="button" class="insteltegel glas" aria-label="Afmelden" (click)="askSignOut()">
            <span class="vak"><fa-icon [icon]="faRightFromBracket" /></span>
            <fa-icon class="pijltje" [icon]="faChevronRight" />
            <span class="tekst">
              <b>Afmelden</b>
              <small>Op dit toestel</small>
            </span>
          </button>
        </div>
        @if (account.isSuperadmin()) {
          <button type="button" class="glas wistegel" routerLink="/instellingen/gebruikers">
            <span class="vak"><fa-icon [icon]="faUsers" /></span>
            <span>Gebruikers</span>
            <fa-icon class="pijltje" [icon]="faChevronRight" />
          </button>
        } @else {
          <button type="button" class="glas wistegel" routerLink="/instellingen/verwijderen">
            <span class="vak"><fa-icon [icon]="faTrashCan" /></span>
            <span>Account verwijderen</span>
            <fa-icon class="pijltje" [icon]="faChevronRight" />
          </button>
        }
      </div>
    }

    <!-- Het venster van de route ligt boven de pagina, bv. instellingen/wachtwoord -->
    <router-outlet />
  `
})
export class Settings {
  private router = inject(Router);
  private fixed = inject(Fixed);
  private ledger = inject(Ledger);
  private notices = inject(Notices);
  account = inject(Account);
  screen = inject(Screen);
  lock = inject(Lock);
  faceId = inject(FaceId);

  faChevronRight = faChevronRight;
  faFaceSmile = faFaceSmile;
  faLock = faLock;
  faRightFromBracket = faRightFromBracket;
  faTrashCan = faTrashCan;
  faUsers = faUsers;
  iconOf = iconOf;

  PIN_LENGTH = PIN_LENGTH;

  // De tegels die een venster of een pagina openen
  tiles = computed<Tile[]>(() => [
    { icon: 'lock', name: 'Pincode wijzigen', detail: 'Kies een nieuwe', label: 'Pincode wijzigen', link: '/instellingen/pincode' },
    { icon: 'key', name: 'Wachtwoord', detail: 'Kies een nieuw', label: 'Wachtwoord wijzigen', link: '/instellingen/wachtwoord' },
    { icon: 'plus', name: 'Inkomsten', detail: this.countOf('income'), label: 'Categorieën voor inkomsten', link: '/instellingen/categorieen/inkomsten' },
    { icon: 'minus', name: 'Uitgaven', detail: this.countOf('expense'), label: 'Categorieën voor uitgaven', link: '/instellingen/categorieen/uitgaven' },
    { icon: 'repeat', name: 'Vaste bedragen', detail: `${this.fixed.all().length} ingesteld`, label: 'Vaste bedragen', link: '/instellingen/vaste-bedragen' }
  ]);

  private countOf(type: TypeCode) {
    const count = this.ledger.categoriesOf(type).length;
    return `${count} ${count === 1 ? 'categorie' : 'categorieën'}`;
  }

  askSignOut() {
    const stored = DEMO ? [] : ['Je gegevens verdwijnen van dit toestel.', 'Online blijft alles bewaard.'];
    const lines = [...stored, 'Aanmelden doe je met je wachtwoord.'];
    const wide = DEMO ? undefined : { ...SIGN_OUT, subtitle: this.account.current()?.email ?? '' };
    this.notices.ask('Afmelden?', { lines: lines, wide: wide }, 'Afmelden', () => {
      this.lock.signOut().catch((error) => this.notices.error('Afmelden is niet gelukt', { lines: [messageOf(error)] }));
    });
  }

  // Er blijft altijd minstens 1 manier over om de app te openen
  togglePin() {
    if (!this.lock.hasPin()) {
      this.router.navigate(['/instellingen/pincode']);
      return;
    }
    if (!this.lock.hasFaceId()) {
      this.keepOne('Face ID');
      return;
    }
    this.account.update({ pin: null, pinKey: null });
  }

  async toggleFaceId() {
    if (this.lock.hasFaceId()) {
      if (!this.lock.hasPin()) {
        this.keepOne('de pincode');
        return;
      }
      this.account.update({ faceId: null });
      return;
    }
    try {
      this.account.update({ faceId: await this.faceId.register(this.account.name()) });
    } catch {
      this.notices.error('Face ID is niet ingesteld', { lines: ['Probeer het opnieuw.'] });
    }
  }

  private keepOne(other: string) {
    this.notices.error('Dit kan niet uit', { lines: [`Zet eerst ${other} aan.`, `Zo blijft ${APP_NAME} altijd op slot.`] });
  }
}
