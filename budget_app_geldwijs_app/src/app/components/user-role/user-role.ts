import { Component, OnInit, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCheck, faChevronRight, faEyeSlash, faLifeRing, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { ListedUser, RoleCode } from '../../models/user';
import { Notices } from '../../services/notices';
import { UserAdmin, roleName } from '../../services/user-admin';
import { Users } from '../../services/users';
import { Screen } from '../../services/screen';
import { Face } from '../face/face';
import { RoleChoice } from '../role-choice/role-choice';
import { RoleTable } from '../role-table/role-table';

// Een gebruiker: zijn rol wijzigen, zijn toegang herstellen of zijn account verwijderen
@Component({
  selector: 'app-user-role',
  imports: [Face, FaIconComponent, RoleChoice, RoleTable, RouterLink],
  host: { style: 'display: contents' },
  template: `
    @if (user(); as user) {
      @if (screen.isDesktop()) {
        <div class="donker wietegel">
          <app-face photo="" />
          <span><b>{{ user.name }}</b><small>{{ user.email }}</small></span>
        </div>
        <app-role-table class="rechts" [chosen]="role()" />
      }
      <div class="rolkeuze" role="radiogroup" aria-label="Rol">
        <app-role-choice [(value)]="role" (click)="admin.errorMessage.set('')" />
        @if (users.isMe(user)) {
          <div class="keuzerij">
            <span class="vak"><fa-icon [icon]="faEyeSlash" /></span>
            <span>
              <b>Bedragen blijven privé</b>
              <small>Je ziet die van anderen niet</small>
            </span>
          </div>
        } @else {
          <button type="button" class="keuzerij" routerLink="herstellen">
            <span class="vak"><fa-icon [icon]="faLifeRing" /></span>
            <span>
              <b>Toegang herstellen</b>
              <small>Wachtwoord en herstelcode kwijt</small>
            </span>
            <fa-icon [icon]="faChevronRight" />
          </button>
        }
        @if (screen.isDesktop()) {
          <button type="button" class="keuzerij" routerLink="verwijderen">
            <span class="vak"><fa-icon [icon]="faTrashCan" /></span>
            <span>
              <b>Account verwijderen</b>
              <small>Dit kan je niet ongedaan maken</small>
            </span>
            <fa-icon [icon]="faChevronRight" />
          </button>
        }
      </div>
      <div class="row g-2 venster-voet">
        <div class="col">
          @if (screen.isDesktop()) {
            <button type="button" class="knop licht" (click)="admin.openList()">Annuleren</button>
          } @else {
            <button type="button" class="knop licht" routerLink="verwijderen">
              <fa-icon [icon]="faTrashCan" />
              Verwijderen
            </button>
          }
        </div>
        <div class="col">
          <button type="button" class="knop framboos" [disabled]="admin.sending() || role() === user.roleCode" (click)="save(user)">
            <fa-icon [icon]="faCheck" />
            Bewaren
          </button>
        </div>
      </div>
    }
  `
})
export class UserRole implements OnInit {
  id = input.required<string>();   // uit de URL: gebruikers/:id

  private router = inject(Router);
  private notices = inject(Notices);
  users = inject(Users);
  admin = inject(UserAdmin);
  screen = inject(Screen);

  faCheck = faCheck;
  faChevronRight = faChevronRight;
  faEyeSlash = faEyeSlash;
  faLifeRing = faLifeRing;
  faTrashCan = faTrashCan;

  user = computed(() => this.users.find(this.id()));
  // De aangeduide rol: die van de gebruiker, tot je een andere kiest
  role = linkedSignal<RoleCode>(() => this.user()?.roleCode ?? 'user');

  ngOnInit() {
    this.admin.errorMessage.set('');
  }

  save(user: ListedUser) {
    const before = user.roleCode;
    const after = this.role();
    if (this.users.isMe(user)) {
      this.giveUpRole(user);
      return;
    }
    this.admin.run(async () => {
      await this.users.setRole(user, after);
      await this.admin.tell('Rol gewijzigd', [`${user.name} is nu ${roleName(after)}.`], async () => {
        await this.users.setRole(user, before);
        await this.admin.tell('Ongedaan gemaakt', [`${user.name} is weer ${roleName(before)}.`]);
      });
    });
  }

  // Neemt een superadmin zijn eigen rol weg, dan kan hij dat niet zelf ongedaan maken
  private giveUpRole(user: ListedUser) {
    if (this.users.isOnlySuperadmin()) {
      this.admin.errorMessage.set('Er moet minstens 1 superadmin blijven');
      return;
    }
    this.admin.ask('Ben je zeker?', ['Je kan daarna geen gebruikers', 'meer beheren.'], 'Ja, wijzigen', async () => {
      await this.users.setRole(user, 'user');
      this.notices.success('Rol gewijzigd', { lines: ['Je bent nu User.'] });
      await this.router.navigate(['/instellingen']);
    });
  }
}
