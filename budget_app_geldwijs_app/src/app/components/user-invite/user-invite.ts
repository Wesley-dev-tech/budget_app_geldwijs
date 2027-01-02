import { Component, inject, signal } from '@angular/core';
import { form, FormField, maxLength } from '@angular/forms/signals';
import { RoleCode } from '../../models/user';
import { emailAddress, firstError } from '../../services/form-errors';
import { Screen } from '../../services/screen';
import { UserAdmin } from '../../services/user-admin';
import { Field } from '../field/field';
import { InfoTile } from '../info-tile/info-tile';
import { RoleChoice } from '../role-choice/role-choice';
import { RoleTable } from '../role-table/role-table';

// Iemand uitnodigen: het e-mailadres en de rol. Daarna staat de code er om door te geven.
@Component({
  selector: 'app-user-invite',
  imports: [Field, FormField, InfoTile, RoleChoice, RoleTable],
  host: { style: 'display: contents' },
  template: `
    <form class="stapvorm" novalidate (submit)="invite($event)" (input)="admin.errorMessage.set('')">
      <div class="stapvelden">
        <label appField icon="envelope" label="E-mailadres" hint="Van wie je uitnodigt" type="email" [tile]="screen.isDesktop()" [formField]="inviteForm.email"></label>
      </div>
      <div class="rolkeuze" role="radiogroup" aria-label="Rol">
        <app-role-choice [formField]="inviteForm.role" (click)="admin.errorMessage.set('')" />
      </div>
      @if (screen.isDesktop()) {
        <app-info-tile icon="calendar-days" title="7 dagen geldig" text="Zolang werkt de code" />
        <app-info-tile icon="arrow-up-from-bracket" title="Zelf doorgeven" text="De app stuurt geen mail" />
        <app-role-table class="rechts" [chosen]="inviteModel().role" />
      }
      <div class="row g-2 venster-voet">
        <div class="col"><button type="button" class="knop licht" (click)="back()">Terug</button></div>
        <div class="col"><button type="submit" class="knop framboos" [disabled]="admin.sending()">Code maken</button></div>
      </div>
    </form>
  `
})
export class UserInvite {
  admin = inject(UserAdmin);
  screen = inject(Screen);

  inviteModel = signal<{ email: string; role: RoleCode }>({ email: '', role: 'user' });

  inviteForm = form(this.inviteModel, (field) => {
    emailAddress(field.email);
    maxLength(field.email, 80);
  });

  async invite(event: Event) {
    event.preventDefault();

    if (this.inviteForm().invalid()) {
      this.admin.errorMessage.set(firstError(this.inviteForm));
      return;
    }

    const { email, role } = this.inviteModel();
    await this.admin.invite(email.trim().toLowerCase(), role);
  }

  back() {
    this.admin.errorMessage.set('');
    this.admin.openList();
  }
}
