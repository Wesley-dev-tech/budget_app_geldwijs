import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { ScrollHint } from '../../directives/scroll-hint';
import { ListedUser } from '../../models/user';
import { UserAdmin, daysLeft, roleName, userIcon } from '../../services/user-admin';
import { Users } from '../../services/users';
import { Screen } from '../../services/screen';
import { InfoTile } from '../info-tile/info-tile';
import { iconOf } from '../../services/icons';

// De lijst met gebruikers en uitnodigingen. Tik op een regel voor meer.
@Component({
  selector: 'app-user-list',
  imports: [FaIconComponent, InfoTile, RouterLink, ScrollHint],
  host: { style: 'display: contents' },
  template: `
    <div class="vastkop">
      <div class="donker vastsom">
        <span>
          <b>Met een account</b>
          <small>{{ open() }}</small>
        </span>
        <strong>{{ users.active().length }}</strong>
      </div>
      @if (screen.isDesktop()) {
        @for (tile of tiles(); track tile.icon) {
          <app-info-tile [icon]="tile.icon" [title]="tile.title" [text]="tile.text" />
        }
      }
    </div>
    <div class="blad-lijst vastlijst" appScrollHint>
      @for (user of users.list(); track user.email) {
        <button type="button" class="regel" (click)="show(user)">
          <span class="vak"><fa-icon [icon]="iconOf(userIcon(user))" /></span>
          <span>
            <b>{{ user.name ?? 'Uitgenodigd' }}</b>
            <small>{{ user.email }}</small>
          </span>
          <span class="rolpil">{{ user.id ? roleName(user.roleCode) : daysLeft(user) }}</span>
        </button>
      }
    </div>
    <div class="row g-2 venster-voet">
      @if (screen.isDesktop()) {
        <div class="col"><button type="button" class="knop licht" routerLink="/instellingen">Sluiten</button></div>
      }
      <div class="col">
        <button type="button" class="knop framboos" routerLink="/instellingen/gebruikers/nieuw">
          <fa-icon [icon]="faPlus" />
          Gebruiker toevoegen
        </button>
      </div>
    </div>
  `
})
export class UserList {
  private admin = inject(UserAdmin);
  private router = inject(Router);
  users = inject(Users);
  screen = inject(Screen);

  faPlus = faPlus;
  iconOf = iconOf;

  userIcon = userIcon;
  roleName = roleName;
  daysLeft = daysLeft;

  open = computed(() => {
    const count = this.users.invited().length;
    return count ? `${count} ${count === 1 ? 'uitnodiging staat' : 'uitnodigingen staan'} open` : 'Geen uitnodigingen open';
  });

  // Op een computer: hoeveel er van elke soort zijn
  tiles = computed(() => {
    const superadmins = this.users.active().filter((user) => user.roleCode === 'superadmin').length;
    const others = this.users.active().length - superadmins;
    const invited = this.users.invited().length;
    return [
      { icon: 'user-shield', title: `${superadmins} ${superadmins === 1 ? 'superadmin' : 'superadmins'}`, text: 'Beheert ook de gebruikers' },
      { icon: 'user', title: `${others} ${others === 1 ? 'user' : 'users'}`, text: 'Beheert enkel de eigen gegevens' },
      { icon: 'envelope', title: `${invited} uitgenodigd`, text: 'Nog geen account gemaakt' },
      { icon: 'lock', title: 'Bedragen blijven privé', text: 'Je ziet die van anderen niet' }
    ];
  });

  // Een uitnodiging heeft nog geen id, daarom staat ze niet met een id in het adres
  show(user: ListedUser) {
    if (user.id === null) {
      this.admin.openInvitation(user);
    } else {
      this.router.navigate(['/instellingen/gebruikers', user.id]);
    }
  }
}
