import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faArrowLeft, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Screen } from '../../services/screen';
import { UserAdmin, userIcon } from '../../services/user-admin';
import { Users } from '../../services/users';
import { View } from '../../services/view';
import { iconOf } from '../../services/icons';

interface Head {
  icon: string;
  title: string;
  text: string;
  canGoBack?: boolean;   // waar onderaan geen knop Terug staat
}

const STEPS = ['nieuw', 'code', 'uitnodiging'];

// Het venster Gebruikers, enkel voor een superadmin: wie heeft er een account, wie is er uitgenodigd, en iemand toevoegen.
// Hier staat enkel de kop. Elke stap eronder is een eigen component met een eigen route (zie app.routes.ts).
// Bedragen van iemand anders staan hier nergens, want de API geeft die nooit door.
@Component({
  selector: 'app-users-dialog',
  imports: [FaIconComponent, Modal, RouterOutlet],
  template: `
    <dialog class="venster blad" aria-labelledby="users-title" [appModal]="admin.isOpen()" (closed)="close()">
      <div class="venster-kop">
        <span class="vak"><fa-icon [icon]="iconOf(head().icon)" /></span>
        <div class="tekst">
          <h2 id="users-title" tabindex="-1">{{ head().title }}</h2>
          <small role="status" [class.mis]="admin.errorMessage()">{{ admin.errorMessage() || head().text }}</small>
        </div>
        @if (head().canGoBack) {
          <button type="button" class="rond" aria-label="Terug" (click)="admin.openList()"><fa-icon [icon]="faArrowLeft" /></button>
        }
        <button type="button" class="rond sluit" aria-label="Sluiten" (click)="close()"><fa-icon [icon]="faXmark" /></button>
      </div>
      <router-outlet />
    </dialog>
  `
})
export class UsersDialog implements OnInit, OnDestroy {
  private router = inject(Router);
  private users = inject(Users);
  private view = inject(View);
  private screen = inject(Screen);
  admin = inject(UserAdmin);

  faArrowLeft = faArrowLeft;
  faXmark = faXmark;
  iconOf = iconOf;

  // De kop hoort bij de stap in het adres: gebruikers, gebruikers/nieuw, gebruikers/:id, ...
  head = computed<Head>(() => {
    const [step, next] = this.view.url().split('/').slice(3);
    const given = this.admin.given();
    const invitation = this.admin.invitation();
    const user = this.users.find(step);

    if (step === 'nieuw') {
      return { icon: 'user-plus', title: 'Gebruiker toevoegen', text: 'Je krijgt een code om door te geven' };
    }
    if (step === 'code' && given) {
      return { icon: given.role ? 'user-plus' : 'life-ring', title: `Code voor ${given.name}`, text: given.email, canGoBack: true };
    }
    if (step === 'uitnodiging' && invitation) {
      return { icon: 'envelope', title: 'Uitgenodigd', text: invitation.email, canGoBack: true };
    }
    if (user && next === 'herstellen') {
      return { icon: 'life-ring', title: 'Toegang herstellen', text: user.email };
    }
    if (user && this.screen.isDesktop()) {
      return { icon: 'users', title: 'Gebruiker', text: 'Rol en toegang', canGoBack: true };
    }
    if (user) {
      return { icon: userIcon(user), title: user.name ?? '', text: user.email, canGoBack: true };
    }
    return { icon: 'users', title: 'Gebruikers', text: 'Tik op een gebruiker voor meer' };
  });

  // Bij het openen altijd de nieuwste lijst
  async ngOnInit() {
    this.admin.clear();
    await this.admin.run(() => this.users.load());
    // Het adres wees naar een gebruiker die er niet (meer) is
    const step = this.view.url().split('/')[3] ?? '';
    if (step && !STEPS.includes(step) && this.users.find(step) === null) {
      this.admin.openList();
    }
  }

  ngOnDestroy() {
    this.admin.clear();
  }

  close() {
    this.router.navigate(['/instellingen']);
  }
}
