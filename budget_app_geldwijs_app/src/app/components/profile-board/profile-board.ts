import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, maxLength, validate } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCamera, faCheck, faMoon, faSun, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { ThemeCode } from '../../models/user';
import { Account } from '../../services/account';
import { messageOf } from '../../services/api';
import { emailAddress, filled, firstError } from '../../services/form-errors';
import { Notices } from '../../services/notices';
import { ProfileDraft } from '../../services/profile-draft';
import { THEMES, Theme } from '../../services/theme';
import { View } from '../../services/view';
import { Face } from '../face/face';
import { Field } from '../field/field';

// Mijn gegevens op een computer: alles in 1 venster. Links de foto, de naam en het adres, rechts het thema en de weergave.
// Op de iPhone heeft elk deel een eigen stap (profile-overview en de andere). De adressen zijn dezelfde.
@Component({
  selector: 'app-profile-board',
  imports: [Face, FaIconComponent, Field, FormField],
  host: { style: 'display: contents' },
  template: `
    <form class="stapvorm" novalidate (submit)="save($event)" (input)="draft.errorMessage.set('')">
      <div class="vlak fotokeuze">
        <app-face [photo]="draft.photo()" />
        <span>
          <button type="button" class="knop wijn" (click)="file.click()">
            <fa-icon [icon]="faCamera" />
            {{ draft.photo() ? 'Andere foto' : 'Foto kiezen' }}
          </button>
          <button type="button" class="knop licht" [disabled]="!draft.photo()" (click)="draft.photo.set('')">
            <fa-icon [icon]="faTrashCan" />
            Foto wissen
          </button>
        </span>
      </div>
      <label appField id="profile-name" icon="user" label="Naam" hint="Hoe mogen we je noemen?" autocomplete="name" [tile]="true"
             [formField]="profileForm.name"></label>
      <label appField id="profile-email" icon="envelope" label="E-mailadres" hint="Waarmee je je aanmeldt" type="email" autocomplete="email"
             [tile]="true" [formField]="profileForm.email"></label>
      <label appField icon="lock" label="Bevestig met je wachtwoord" hint="Enkel bij een nieuw e-mailadres" type="password"
             autocomplete="current-password" [tile]="true" [formField]="profileForm.password"></label>

      <section class="vlak themavlak" aria-labelledby="theme-title">
        <h3 id="theme-title">Thema</h3>
        <div class="kaartkeuze">
          @for (code of CODES; track code) {
            <button type="button" [attr.aria-pressed]="theme.code() === code" (click)="draft.chooseTheme(code, theme.isDark())">
              <span class="themabeeld" data-bs-theme="light" [attr.data-theme]="code"><i></i><i></i><i></i></span>
              <b>{{ THEMES[code].name }}</b>
            </button>
          }
        </div>
      </section>
      <section class="vlak weergavevlak" aria-labelledby="look-title">
        <h3 id="look-title">Weergave</h3>
        <div class="kaartkeuze">
          <button type="button" [attr.aria-pressed]="!theme.isDark()" (click)="draft.chooseTheme(theme.code(), false)">
            <fa-icon [icon]="faSun" />
            <b>Licht</b>
          </button>
          <button type="button" [attr.aria-pressed]="theme.isDark()" (click)="draft.chooseTheme(theme.code(), true)">
            <fa-icon [icon]="faMoon" />
            <b>Donker</b>
          </button>
        </div>
      </section>

      <div class="row g-2 venster-voet">
        <div class="col"><button type="button" class="knop licht" (click)="close()">Annuleren</button></div>
        <div class="col">
          <button type="submit" class="knop framboos" [disabled]="sending()">
            <fa-icon [icon]="faCheck" />
            Bewaren
          </button>
        </div>
      </div>
    </form>
    <input type="file" accept="image/*" hidden #file (change)="draft.choosePhoto(file)" />
  `
})
export class ProfileBoard {
  private router = inject(Router);
  private view = inject(View);
  private account = inject(Account);
  private notices = inject(Notices);
  draft = inject(ProfileDraft);
  theme = inject(Theme);

  faCamera = faCamera;
  faCheck = faCheck;
  faMoon = faMoon;
  faSun = faSun;
  faTrashCan = faTrashCan;

  THEMES = THEMES;
  CODES = Object.keys(THEMES) as ThemeCode[];

  sending = signal(false);   // true zolang we op de server wachten

  profileModel = signal({ name: this.account.current()?.name ?? '', email: this.account.current()?.email ?? '', password: '' });
  private email = computed(() => this.profileModel().email.trim().toLowerCase());
  private emailChanged = computed(() => this.email() !== this.account.current()?.email);

  profileForm = form(this.profileModel, (field) => {
    filled(field.name, 'Vul je naam in');
    maxLength(field.name, 30);
    emailAddress(field.email);
    maxLength(field.email, 80);
    validate(field.password, ({ value }) =>
      this.emailChanged() && value() === '' ? { kind: 'required', message: 'Bevestig je nieuwe adres met je wachtwoord' } : null);
    maxLength(field.password, 72);
  });

  constructor() {
    // Het adres zegt waar je wil beginnen: gegevens/naam of gegevens/email
    afterNextRender(() => {
      const step = this.view.url().split('/')[3];
      const field = step === 'naam' ? 'profile-name' : step === 'email' ? 'profile-email' : null;
      if (field) {
        document.querySelector<HTMLInputElement>(`#${field} input`)?.focus();
      }
    });
  }

  close() {
    this.router.navigate(['/instellingen']);
  }

  async save(event: Event) {
    event.preventDefault();

    if (this.profileForm().invalid()) {
      this.draft.errorMessage.set(firstError(this.profileForm));
      return;
    }

    const lines = this.emailChanged() ? ['Meld je voortaan aan met', this.email()] : ['Je account is bijgewerkt.'];
    this.draft.name.set(this.profileModel().name.trim());
    this.draft.email.set(this.email());
    this.draft.password.set(this.profileModel().password);
    this.draft.errorMessage.set('');
    this.sending.set(true);

    try {
      await this.draft.save();
      this.notices.success('Gegevens bewaard', { lines: lines });
      this.close();
    } catch (error) {
      this.draft.errorMessage.set(messageOf(error));
    }

    this.sending.set(false);
  }
}
