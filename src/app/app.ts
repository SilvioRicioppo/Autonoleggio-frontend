import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from './core/auth/auth.service';
import { ProfileService } from './core/state/profile.service';
import { HeaderComponent } from './layout/header.component';
import { ConfirmHostComponent } from './shared/confirm-host.component';
import { ToastsComponent } from './shared/toasts.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, HeaderComponent, ToastsComponent, ConfirmHostComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);
  // Iniettato qui perché si istanzi subito: al login carica profilo e documenti
  protected readonly profile = inject(ProfileService);

  protected readonly year = new Date().getFullYear();
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Banner "completa il profilo": non lo mostriamo nella pagina profilo stessa né in area admin. */
  protected showProfileBanner() {
    const u = this.url();
    return (
      this.auth.authenticated() &&
      this.profile.loaded() &&
      !this.profile.readyToBook() &&
      !u.startsWith('/profilo') &&
      !u.startsWith('/admin')
    );
  }
}
