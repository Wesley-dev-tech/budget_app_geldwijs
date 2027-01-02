import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { Modal } from '../../directives/modal';
import { Notice, Notices } from '../../services/notices';
import { Screen } from '../../services/screen';
import { iconOf } from '../../services/icons';

// De melding in het midden van het scherm. Elke melding in de app ziet er zo uit: een icoon, een titel en de tekst,
// elke zin op een regel. Ze sluit enkel met een knop.
@Component({
  selector: 'app-notice',
  imports: [FaIconComponent, Modal],
  template: `
    <dialog class="venster bericht" aria-labelledby="notice-title" aria-describedby="notice-text" [appModal]="notices.current() !== null"
            [mustAnswer]="true" (closed)="notices.close()">
      @if (notices.current(); as notice) {
        @if (screen.isDesktop() && notice.text.wide; as wide) {
          <div class="venster-kop">
            <span class="vak"><fa-icon [icon]="iconOf(wide.icon)" /></span>
            <div class="tekst">
              <b class="berichtkop">{{ wide.title }}</b>
              <small>{{ wide.subtitle }}</small>
            </div>
            <button type="button" class="rond sluit" aria-label="Sluiten" (click)="cancel(notice)"><fa-icon [icon]="faXmark" /></button>
          </div>
        }
        <div class="berichtvak">
          <span class="berichtlogo"><fa-icon [icon]="iconOf(iconFor(notice))" /></span>
          <h2 id="notice-title" tabindex="-1">{{ notice.title }}</h2>
          <p id="notice-text">
            @if (notice.text.amount) {
              <b>{{ notice.text.amount }}</b>
            }
            @for (line of linesOf(notice); track $index) {
              <span>{{ line }}</span>
            }
          </p>
        </div>
        @if (screen.isDesktop() && notice.text.wide; as wide) {
          <ul class="berichttegels">
            @for (tile of wide.tiles; track tile.icon) {
              <li class="vlak">
                <span class="vak"><fa-icon [icon]="iconOf(tile.icon)" /></span>
                <b>{{ tile.title }}</b>
                <small>{{ tile.text }}</small>
              </li>
            }
          </ul>
        }
        <div class="row g-2 venster-voet">
          @if (notice.cancel; as cancel) {
            <div class="col">
              <button type="button" class="knop licht" (click)="choose(cancel.run)">{{ cancel.label }}</button>
            </div>
          }
          <div class="col">
            <button type="button" class="knop framboos" (click)="choose(notice.confirm.run)">{{ notice.confirm.label }}</button>
          </div>
        </div>
      }
    </dialog>
  `,
})
export class NoticeDialog {
  notices = inject(Notices);
  screen = inject(Screen);

  faXmark = faXmark;
  iconOf = iconOf;

  iconFor({ icon, text }: Notice) {
    return this.screen.isDesktop() && text.wide ? text.wide.icon : icon;
  }

  linesOf({ text }: Notice) {
    return this.screen.isDesktop() && text.wide ? [text.wide.line] : text.lines;
  }

  cancel({ cancel }: Notice) {
    this.choose(cancel?.run ?? (() => {}));
  }

  choose(run: () => void) {
    this.notices.close();
    run();
  }
}
