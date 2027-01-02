import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, maxLength, required, validate } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCheck, faChevronRight, faKey, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Account } from '../../services/account';
import { messageOf } from '../../services/api';
import { firstError, newPassword } from '../../services/form-errors';
import { Lock } from '../../services/lock';
import { LoginDraft } from '../../services/login-draft';
import { Notices } from '../../services/notices';
import { MIN_PASSWORD } from '../../services/rules';
import { Screen } from '../../services/screen';
import { Field } from '../field/field';
import { PasswordRules } from '../password-rules/password-rules';
import { PasswordStrength } from '../password-strength/password-strength';

// Het venster om het wachtwoord te wijzigen, met eronder hoe sterk het nieuwe is.
// Daarna moeten andere toestellen zich opnieuw aanmelden, en is er een nieuwe herstelcode.
@Component({
  selector: 'app-password-dialog',
  imports: [FaIconComponent, Field, FormField, Modal, PasswordRules, PasswordStrength],
  template: `
    <dialog class="venster" aria-labelledby="password-title" [appModal]="notices.current() === null" (closed)="close()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="faKey" /></span>
        <div class="tekst">
          <h2 id="password-title" tabindex="-1">Wachtwoord</h2>
          <small role="status" [class.mis]="errorMessage()">{{ errorMessage() || (screen.isDesktop() ? 'Kies een nieuw wachtwoord' : 'Kies een nieuw') }}</small>
        </div>
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="close()"><fa-icon [icon]="faXmark" /></button>
      </div>
      <form class="stapvorm" novalidate (submit)="save($event)" (input)="errorMessage.set('')">
        @if (screen.isDesktop()) {
          <label appField icon="lock" label="Huidig wachtwoord" hint="Het wachtwoord van nu" type="password" autocomplete="current-password"
                 [tile]="true" [formField]="passwordForm.currentPassword"></label>
          <label appField icon="key" label="Nieuw wachtwoord" hint="Kies een nieuw" type="password" autocomplete="new-password"
                 [tile]="true" [formField]="passwordForm.newPassword"></label>
          <label appField icon="key" label="Herhaal nieuw wachtwoord" hint="Typ het nog een keer" type="password" autocomplete="new-password"
                 [tile]="true" [formField]="passwordForm.repeated"></label>
          <div class="donker lengtetegel" role="status">
            <span><b>Lengte</b><b>{{ passwordModel().newPassword.length }} van {{ MIN_PASSWORD }} tekens</b></span>
            <div class="streepjes" aria-hidden="true">
              @for (number of STEPS; track number) {
                <i [class.aan]="passwordModel().newPassword.length >= number"></i>
              }
            </div>
          </div>
          <button type="button" class="keuzerij" (click)="forgot()">
            <span class="vak"><b class="teken">?</b></span>
            <span>
              <b>Wachtwoord vergeten?</b>
              <small>Maak een nieuw met je herstelcode</small>
            </span>
            <fa-icon class="pijltje" [icon]="faChevronRight" />
          </button>
          <app-password-rules [password]="passwordModel().newPassword" [current]="passwordModel().currentPassword" />
        } @else {
          <div class="stapvelden">
            <label appField icon="lock" label="Huidig wachtwoord" type="password" autocomplete="current-password"
                   [formField]="passwordForm.currentPassword"></label>
            <label appField icon="key" label="Nieuw wachtwoord" type="password" autocomplete="new-password"
                   [formField]="passwordForm.newPassword"></label>
          </div>
          <app-password-strength [password]="passwordModel().newPassword" [known]="[account.name(), account.current()?.email ?? '']" />
        }
        <div class="row g-2 venster-voet">
          <div class="col">
            @if (screen.isDesktop()) {
              <button type="button" class="knop licht" (click)="close()">Annuleren</button>
            } @else {
              <button type="button" class="knop licht" (click)="forgot()">Vergeten?</button>
            }
          </div>
          <div class="col">
            <button type="submit" class="knop framboos" [disabled]="sending()">
              <fa-icon [icon]="faCheck" />
              Bewaren
            </button>
          </div>
        </div>
      </form>
    </dialog>
  `
})
export class PasswordDialog {
  private router = inject(Router);
  private lock = inject(Lock);
  private draft = inject(LoginDraft);
  account = inject(Account);
  notices = inject(Notices);
  screen = inject(Screen);

  faCheck = faCheck;
  faChevronRight = faChevronRight;
  faKey = faKey;
  faXmark = faXmark;

  MIN_PASSWORD = MIN_PASSWORD;
  STEPS = Array.from({ length: MIN_PASSWORD }, (_, index) => index + 1);

  passwordModel = signal({ currentPassword: '', newPassword: '', repeated: '' });

  passwordForm = form(this.passwordModel, (field) => {
    required(field.currentPassword, { message: 'Vul je huidige wachtwoord in' });
    maxLength(field.currentPassword, 72);
    newPassword(field.newPassword);
    maxLength(field.newPassword, 72);
    // Herhalen gebeurt enkel op een computer: daar is er plaats voor een derde veld
    validate(field.repeated, ({ value, valueOf }) =>
      this.screen.isDesktop() && value() !== valueOf(field.newPassword) ? { kind: 'repeated', message: 'De nieuwe wachtwoorden zijn niet gelijk' } : null);
    maxLength(field.repeated, 72);
  });

  errorMessage = signal('');
  sending = signal(false);   // true zolang we op de server wachten

  close() {
    this.router.navigate(['/instellingen']);
  }

  // Het huidige wachtwoord vergeten: een nieuw kiezen met de herstelcode
  forgot() {
    this.draft.email.set(this.account.current()?.email ?? '');
    this.lock.go('/wachtwoord-vergeten');
  }

  async save(event: Event) {
    event.preventDefault();

    if (this.passwordForm().invalid()) {
      this.errorMessage.set(firstError(this.passwordForm));
      return;
    }

    const { currentPassword, newPassword } = this.passwordModel();
    this.sending.set(true);
    this.errorMessage.set('');

    try {
      const { recoveryCode } = await this.account.changePassword(currentPassword, newPassword);
      await this.lock.showRecoveryCode(recoveryCode);
    } catch (error) {
      this.errorMessage.set(messageOf(error));
    }

    this.sending.set(false);
  }
}
