import { Component, input, model, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { iconOf } from '../../services/icons';

// Een invulveld op een regel met een icoon ervoor. Het oogje bij een wachtwoord toont of je het nu kan lezen: open of doorstreept.
// Het werkt met [formField] van Signal Forms: dat vult value in, en maxLength uit de regels van het formulier.
@Component({
  selector: 'label[appField]',
  imports: [FaIconComponent],
  host: { class: 'veldrij' },
  template: `
    <fa-icon [icon]="iconOf(icon())" />
    <input [type]="shown() ? 'text' : type()" [value]="value()" (input)="value.set(field.value)" (blur)="touched.set(true)" #field
           [placeholder]="label()" [attr.aria-label]="label()" [attr.maxlength]="maxLength()" [attr.autocomplete]="autocomplete()"
           [attr.inputmode]="type() === 'email' ? 'email' : numeric() ? 'numeric' : null"
           [attr.autocapitalize]="type() === 'text' && !numeric() ? capitals() : 'none'" autocorrect="off" spellcheck="false" />
    @if (type() === 'password') {
      <button type="button" class="oog" [attr.aria-label]="shown() ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'" (click)="shown.set(!shown())">
        <fa-icon [icon]="shown() ? faEye : faEyeSlash" />
      </button>
    }
  `
})
export class Field implements FormValueControl<string> {
  value = model('');
  touched = model(false);
  maxLength = input<number | undefined>(undefined);

  icon = input.required<string>();
  label = input.required<string>();
  type = input<'text' | 'email' | 'password'>('text');
  autocomplete = input('off');
  numeric = input(false);
  capitals = input<'words' | 'characters'>('words');

  faEye = faEye;
  faEyeSlash = faEyeSlash;
  iconOf = iconOf;

  shown = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld
}
