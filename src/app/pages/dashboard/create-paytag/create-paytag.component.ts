import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { PaytagService } from '../../../core/services/paytag.service';

@Component({
  selector: 'app-create-paytag',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-paytag.component.html',
  styleUrl: './create-paytag.component.scss'
})
export class CreatePaytagComponent {
  private paytagService = inject(PaytagService);
  private router = inject(Router);
  private spinner = inject(NgxSpinnerService);

  handle = '';
  displayName = '';
  isLoading = signal(false);
  isChecking = signal(false);
  isAvailable = signal<boolean | null>(null);
  unavailableReason = signal<string>('');
  errorMessage = signal('');
  successMessage = signal('');

  private checkTimeout: any;

  onHandleChange(): void {
    // Reset availability
    this.isAvailable.set(null);
    this.unavailableReason.set('');
    this.errorMessage.set('');

    // Clear previous timeout
    if (this.checkTimeout) {
      clearTimeout(this.checkTimeout);
    }

    // Only check if handle is valid
    if (this.handle.length >= 3 && /^[a-z0-9-]+$/.test(this.handle)) {
      this.isChecking.set(true);

      // Debounce availability check
      this.checkTimeout = setTimeout(() => {
        this.checkAvailability();
      }, 500);
    }
  }

  private checkAvailability(): void {
    this.paytagService.checkHandleAvailability(this.handle).subscribe({
      next: (response) => {
        this.isChecking.set(false);
        this.isAvailable.set(response.available);
        
        // Set detailed reason if not available
        if (!response.available && response.reasons) {
          if (response.reasons.inDatabase) {
            this.unavailableReason.set('Handle already exists in database');
          } else if (response.reasons.ensSubdomainExists) {
            this.unavailableReason.set('ENS subdomain already exists');
          } else {
            this.unavailableReason.set('Handle is not available');
          }
        } else {
          this.unavailableReason.set('');
        }
      },
      error: () => {
        this.isChecking.set(false);
        this.isAvailable.set(null);
        this.unavailableReason.set('');
      }
    });
  }

  async onSubmit(): Promise<void> {
    if (!this.handle || this.isAvailable() !== true) return;

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.spinner.show();

    const request = {
      handle: this.handle,
      displayName: this.displayName || undefined
    };

    this.paytagService.createPayTag(request).subscribe({
      next: (payTag) => {
        this.spinner.hide();
        this.isLoading.set(false);
        this.successMessage.set('PayTag created successfully!');

        // Navigate to dashboard after short delay
        setTimeout(() => {
          this.router.navigate(['/app']);
        }, 1500);
      },
      error: (error) => {
        this.spinner.hide();
        this.isLoading.set(false);
        this.errorMessage.set(
          error.error?.message || 'Failed to create PayTag. Please try again.'
        );
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/app']);
  }
}
