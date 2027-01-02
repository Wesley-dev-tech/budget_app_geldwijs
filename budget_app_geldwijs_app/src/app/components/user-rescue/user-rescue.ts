import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { ListedUser } from '../../models/user';
import { firstError } from '../../services/form-errors';
import { Screen } from '../../services/screen';
import { UserAdmin } from '../../services/user-admin';
import { Users } from '../../services/users';
import { Face } from '../face/face';
import { Field } from '../field/field';
import { InfoTile } from '../info-tile/info-tile';

// Hoe het herstellen verloopt, voor een computer
const STEPS = [
  { title: 'Vul je wachtwoord in', text: 'Dat van jou, niet dat van de gebruiker' },
  { title: 'Kies Code maken', text: 'Je ziet de herstelcode maar 1 keer' },
  { title: 'Geef de code door', text: 'Zelf, want de app stuurt geen mail' },
  { title: 'Aanmelden, dan Vergeten?', text: 'Daar vult de gebruiker de code in' },
  { title: 'Nieuw wachtwoord kiezen', text: 'Alle toestellen worden afgemeld' }
];

// Een gebruiker redden die zijn wachtwoord en zijn herstelcode kwijt is: een nieuwe herstelcode die 1 uur werkt.
// De superadmin bevestigt dat met zijn eigen wachtwoord.
@Component({
  selector: 'app-user-rescue',
  imports: [Face, Field, FormField, InfoTile, RouterLink],
  host: { style: 'display: contents' },
  template: `
    @if (user(); as user) {
      <form class="stapvorm" novalidate (submit)="rescue($event, user)" (input)="admin.errorMessage.set('')">
        @if (screen.isDesktop()) {
          <div class="donker wietegel">
            <app-face photo="" />
            <span><b>{{ user.name }}</b><small>{{ user.email }}</small></span>
          </div>
        }
        <div class="stapvelden">
          <label appField icon="key" label="Je eigen wachtwoord" hint="Zo weten we dat jij het bent" type="password"
                 autocomplete="current-password" [tile]="screen.isDesktop()"
                 [formField]="rescueForm.password"></label>
        </div>
        @if (screen.isDesktop()) {
          <app-info-tile icon="calendar-day" title="1 uur geldig" text="Daarna maak je een nieuwe code" />
          <app-info-tile icon="key" title="1 keer te gebruiken" text="Daarna werkt ze niet meer" />
          <app-info-tile icon="rotate" title="Vervangt de vorige code" text="Een oudere herstelcode vervalt" />
          @for (step of STEPS; track step.title) {
            <app-info-tile class="rechts" [mark]="'' + ($index + 1)" [title]="step.title" [text]="step.text" />
          }
        } @else {
          <div class="stapbeeld">
            <p>Je krijgt een nieuwe herstelcode voor {{ user.name }}. Die werkt maar 1 uur. Alle bedragen blijven bewaard.</p>
          </div>
        }
        <div class="row g-2 venster-voet">
          <div class="col">
            <button type="button" class="knop licht" [routerLink]="['/instellingen/gebruikers', user.id]">Terug</button>
          </div>
          <div class="col"><button type="submit" class="knop framboos" [disabled]="admin.sending()">Code maken</button></div>
        </div>
      </form>
    }
  `
})
export class UserRescue {
  id = input.required<string>();   // uit de URL: gebruikers/:id/herstellen

  private users = inject(Users);
  admin = inject(UserAdmin);
  screen = inject(Screen);

  STEPS = STEPS;

  user = computed(() => this.users.find(this.id()));

  rescueModel = signal({ password: '' });

  rescueForm = form(this.rescueModel, (field) => {
    required(field.password, { message: 'Vul je eigen wachtwoord in' });
    maxLength(field.password, 72);
  });

  async rescue(event: Event, user: ListedUser) {
    event.preventDefault();

    if (this.rescueForm().invalid()) {
      this.admin.errorMessage.set(firstError(this.rescueForm));
      return;
    }

    await this.admin.run(async () => {
      const { code } = await this.users.rescue(user, this.rescueModel().password);
      await this.admin.showCode({ name: user.name ?? '', email: user.email, code: code, role: null });
    });
  }
}
