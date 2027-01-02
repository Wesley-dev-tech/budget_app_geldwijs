import { Component, OnInit, inject } from '@angular/core';
import { ListedUser } from '../../models/user';
import { Screen } from '../../services/screen';
import { UserAdmin, daysLeft, roleName } from '../../services/user-admin';
import { Users } from '../../services/users';
import { InfoTile } from '../info-tile/info-tile';
import { RoleTable } from '../role-table/role-table';

// Een uitnodiging die nog open staat: intrekken, of een nieuwe code maken
@Component({
  selector: 'app-user-invitation',
  imports: [InfoTile, RoleTable],
  host: { style: 'display: contents' },
  template: `
    @if (admin.invitation(); as invitation) {
      @if (screen.isDesktop()) {
        <div class="donker vastsom">
          <span><b>De code</b><small>Uitgenodigd als {{ roleName(invitation.roleCode) }}</small></span>
          <strong>{{ daysLeft(invitation) }}</strong>
        </div>
        <app-info-tile icon="envelope" title="Nog geen account" text="De code is nog niet gebruikt" />
        <app-info-tile icon="key" title="Code kwijt of vervallen?" text="Maak een nieuwe code" />
        <app-info-tile icon="rotate" title="Nieuwe code" text="De vorige code werkt dan niet meer" />
        <app-info-tile icon="trash-can" title="Intrekken" text="Dan kan er geen account gemaakt worden" />
        <app-role-table class="rechts" [chosen]="invitation.roleCode" />
      } @else {
        <div class="donker codevak">
          <small>Uitgenodigd als {{ roleName(invitation.roleCode) }}</small>
          <strong class="tekst">{{ daysLeft(invitation) }}</strong>
          <small>Is de code kwijt of vervallen, maak dan een nieuwe</small>
        </div>
      }
      <div class="row g-2 venster-voet">
        <div class="col">
          <button type="button" class="knop licht" [disabled]="admin.sending()" (click)="withdraw(invitation)">Intrekken</button>
        </div>
        <div class="col">
          <button type="button" class="knop framboos" [disabled]="admin.sending()"
                  (click)="admin.invite(invitation.email, invitation.roleCode)">
            Nieuwe code
          </button>
        </div>
      </div>
    }
  `
})
export class UserInvitation implements OnInit {
  private users = inject(Users);
  admin = inject(UserAdmin);
  screen = inject(Screen);

  roleName = roleName;
  daysLeft = daysLeft;

  // Is het adres rechtstreeks geopend, dan weten we niet over welke uitnodiging het gaat
  ngOnInit() {
    if (this.admin.invitation() === null) {
      this.admin.openList();
    }
  }

  withdraw({ email }: ListedUser) {
    this.admin.ask('Uitnodiging intrekken?', ['De code werkt dan niet meer voor', email], 'Intrekken', async () => {
      await this.users.withdraw(email);
      await this.admin.tell('Uitnodiging ingetrokken', [email, 'kan geen account meer maken.']);
    });
  }
}
