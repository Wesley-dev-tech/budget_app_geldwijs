import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { MIN_PASSWORD, PASSWORD_PARTS } from '../../services/rules';
import { InfoTile } from '../info-tile/info-tile';

// Waaraan een nieuw wachtwoord moet voldoen, op een computer: 1 tegel per voorwaarde, met een vinkje zodra ze in orde is
@Component({
  selector: 'app-password-rules',
  imports: [FaIconComponent, InfoTile],
  host: { style: 'display: contents' },
  template: `
    @for (rule of rules(); track rule.title) {
      <app-info-tile class="rechts" [mark]="rule.mark" [title]="rule.title" [text]="rule.isMet && !rule.isFixed ? 'In orde' : rule.text">
        <span class="vink" [class.aan]="rule.isMet"><fa-icon [icon]="faCheck" /></span>
      </app-info-tile>
    }
  `
})
export class PasswordRules {
  password = input.required<string>();
  current = input.required<string>();   // het huidige wachtwoord, zoals het ingevuld is

  faCheck = faCheck;

  rules = computed(() => {
    const password = this.password();
    const short = MIN_PASSWORD - password.length;
    const [capital, digit, special] = PASSWORD_PARTS;
    return [
      { mark: `${MIN_PASSWORD}`, title: `Minstens ${MIN_PASSWORD} tekens`, text: `Nog ${short} te gaan`, isFixed: false, isMet: short <= 0 },
      { mark: 'A', title: '1 hoofdletter', text: 'Nog niet', isFixed: false, isMet: capital.isIn(password) },
      { mark: '1', title: '1 cijfer', text: 'Nog niet', isFixed: false, isMet: digit.isIn(password) },
      { mark: '!', title: '1 speciaal teken', text: 'Bijvoorbeeld ! of ?', isFixed: false, isMet: special.isIn(password) },
      { mark: '≠', title: 'Een ander wachtwoord', text: 'Niet hetzelfde als je huidige', isFixed: true, isMet: password !== '' && password !== this.current() }
    ];
  });
}
