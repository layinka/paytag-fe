import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-email-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './email-login.component.html',
  styleUrl: './email-login.component.scss'
})
export class EmailLoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private spinner = inject(NgxSpinnerService);

  email = '';
  isLoading = signal(false);
  errorMessage = signal('');

  async onSubmit(): Promise<void> {
    if (!this.email) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.spinner.show();

    this.authService.startAuth(this.email).subscribe({
      next: () => {
        this.spinner.hide();
        this.isLoading.set(false);
        // Navigate to verify OTP page with email
        this.router.navigate(['/auth/verify'], {
          queryParams: { email: this.email }
        });
      },
      error: (error) => {
        this.spinner.hide();
        this.isLoading.set(false);
        this.errorMessage.set(
          error.error?.message || 'Failed to send OTP. Please try again.'
        );
      }
    });
  }
}
