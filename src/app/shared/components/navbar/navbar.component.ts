import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  isAuthenticated = this.authService.isAuthenticated;
  userEmail = computed(() => this.authService.user()?.email || '');
  isMenuOpen = computed(() => false);
  isDropdownOpen = computed(() => false);

  private menuOpen = false;
  private dropdownOpen = false;

  isMenuOpen(): boolean {
    return this.menuOpen;
  }

  isDropdownOpen(): boolean {
    return this.dropdownOpen;
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  toggleDropdown(event: Event): void {
    event.preventDefault();
    this.dropdownOpen = !this.dropdownOpen;
  }

  logout(event: Event): void {
    event.preventDefault();
    this.authService.logout();
  }
}
