import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly userMenuOpen = signal(false);

  protected closeMenus() {
    this.menuOpen.set(false);
    this.userMenuOpen.set(false);
  }

  protected goto(path: string) {
    this.closeMenus();
    void this.router.navigateByUrl(path);
  }
}
