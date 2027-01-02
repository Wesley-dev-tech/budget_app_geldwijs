import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { RoleCode } from '../../models/user';
import { ROLES } from '../../services/user-admin';

// Wat elke rol kan. De API beslist (auth.js en users.js), dit is enkel om te tonen.
const ABILITIES: { name: string; roles: RoleCode[] }[] = [
  { name: 'Inkomsten en uitgaven', roles: ['user', 'superadmin'] },
  { name: 'Eigen categorieën', roles: ['user', 'superadmin'] },
  { name: 'Maand en jaar als pdf', roles: ['user', 'superadmin'] },
  { name: 'Gebruikers uitnodigen', roles: ['superadmin'] },
  { name: 'Rollen wijzigen', roles: ['superadmin'] },
  { name: 'Toegang herstellen', roles: ['superadmin'] },
  { name: 'Gebruikers verwijderen', roles: ['superadmin'] }
];

// De tabel met wat een user en een superadmin kunnen, naast de keuze van een rol. De kolom van de gekozen rol is gekleurd.
@Component({
  selector: 'app-role-table',
  imports: [FaIconComponent],
  host: { class: 'vlak' },
  template: `
    <h3 id="role-table">Wat kan elke rol?</h3>
    <table class="roltabel" aria-labelledby="role-table">
      <thead>
        <tr>
          <td></td>
          @for (role of ROLES; track role.code) {
            <th scope="col" [class.gekozen]="role.code === chosen()">{{ role.name }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (ability of ABILITIES; track ability.name) {
          <tr>
            <th scope="row">{{ ability.name }}</th>
            @for (role of ROLES; track role.code) {
              <td [class.gekozen]="role.code === chosen()" [class.kan]="ability.roles.includes(role.code)">
                <fa-icon [icon]="ability.roles.includes(role.code) ? faCheck : faXmark" />
                <span class="visually-hidden">{{ ability.roles.includes(role.code) ? 'ja' : 'nee' }}</span>
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
  `
})
export class RoleTable {
  chosen = input.required<RoleCode>();

  faCheck = faCheck;
  faXmark = faXmark;

  ROLES = ROLES;
  ABILITIES = ABILITIES;
}
