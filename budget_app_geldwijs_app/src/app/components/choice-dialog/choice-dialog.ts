import { Component, inject, input, model, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Screen } from '../../services/screen';
import { iconOf } from '../../services/icons';

export interface Choice<T> {
  value: T;
  icon: string;
  name: string;
  text?: string;   // een zin eronder, enkel op een computer
}

let count = 0;

// Een pop-up met een paar keuzes naast elkaar. Eronder toont de inhoud (ng-content) meteen wat de keuze betekent.
// Pas met de knop onderaan wordt de keuze overgenomen.
@Component({
  selector: 'app-choice-dialog',
  imports: [FaIconComponent, Modal],
  template: `
    <dialog class="venster" [attr.aria-labelledby]="id" [appModal]="open()" (closed)="closed.emit()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="iconOf(icon())" /></span>
        <div class="tekst">
          <h2 [id]="id" tabindex="-1">{{ title() }}</h2>
          <small>{{ subtitle() }}</small>
        </div>
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="closed.emit()"><fa-icon [icon]="faXmark" /></button>
      </div>
      <ng-content select="[uitleg]" />
      <div class="keuzetegels">
        @for (choice of choices(); track choice.value) {
          <button type="button" class="tegel" [attr.aria-pressed]="choice.value === chosen()" (click)="chosen.set(choice.value)">
            <fa-icon [icon]="iconOf(choice.icon)" />
            <span>
              {{ choice.name }}
              @if (screen.isDesktop() && choice.text) {
                <small>{{ choice.text }}</small>
              }
            </span>
          </button>
        }
      </div>
      <div class="keuzebeeld"><ng-content /></div>
      <div class="row g-2 venster-voet">
        @if (screen.isDesktop()) {
          <div class="col"><button type="button" class="knop licht" (click)="closed.emit()">Annuleren</button></div>
        }
        <div class="col">
          <button type="button" class="knop framboos" (click)="confirmed.emit()">
            <fa-icon [icon]="iconOf(buttonIcon())" />
            {{ button() }}
          </button>
        </div>
      </div>
    </dialog>
  `,
})
export class ChoiceDialog<T> {
  open = input.required<boolean>();
  icon = input.required<string>();
  title = input.required<string>();
  subtitle = input.required<string>();
  choices = input.required<Choice<T>[]>();
  chosen = model.required<T>();
  button = input('Oké');
  buttonIcon = input('check');
  confirmed = output<void>();
  closed = output<void>();

  screen = inject(Screen);

  faXmark = faXmark;
  iconOf = iconOf;

  id = `choice-${++count}`;
}
