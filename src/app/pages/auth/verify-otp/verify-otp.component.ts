import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-verify-otp',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './verify-otp.component.html',
  styleUrl: './verify-otp.component.scss'
})
export class VerifyOtpComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private spinner = inject(NgxSpinnerService);

  email = signal('');
  code = '';
  isLoading = signal(false);
  isResending = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  canResendIn = signal(0);

  private resendTimer: any;

  ngOnInit(): void {
    // Get email from query params
    this.route.queryParams.subscribe(params => {
      const emailParam = params['email'];
      if (emailParam) {
        this.email.set(emailParam);
      } else {
        // No email, redirect back to login
        this.router.navigate(['/auth']);
      }
    });
  }

  async onVerify(): Promise<void> {
    if (!this.code || this.code.length !== 6) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.spinner.show();

    this.authService.verifyOtp(this.email(), this.code).subscribe({
      next: (response) => {
        this.spinner.hide();
        this.isLoading.set(false);
        
        // Check returnUrl from query params
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/app';
        
        // Navigate to dashboard or returnUrl
        this.router.navigate([returnUrl]);
      },
      error: (error) => {
        this.spinner.hide();
        this.isLoading.set(false);
        this.errorMessage.set(
          error.error?.message || 'Invalid or expired code. Please try again.'
        );
        this.code = '';
      }
    });
  }

  resendCode(): void {
    if (this.canResendIn() > 0) return;

    this.isResending.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.authService.startAuth(this.email()).subscribe({
      next: () => {
        this.isResending.set(false);
        this.successMessage.set('New code sent successfully!');
        
        // Start countdown timer (60 seconds)
        this.canResendIn.set(60);
        this.startResendTimer();

        // Clear success message after 3 seconds
        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: (error) => {
        this.isResending.set(false);
        this.errorMessage.set(
          error.error?.message || 'Failed to resend code. Please try again.'
        );
      }
    });
  }

  private startResendTimer(): void {
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
    }

    this.resendTimer = setInterval(() => {
      const current = this.canResendIn();
      if (current <= 0) {
        clearInterval(this.resendTimer);
        return;
      }
      this.canResendIn.set(current - 1);
    }, 1000);
  }

  changeEmail(): void {
    this.router.navigate(['/auth']);
  }

  ngOnDestroy(): void {
    if (this.resendTimer) {
      clearInterval(this.resendTimer);
    }
  }
}
