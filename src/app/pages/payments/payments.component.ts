import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaytagService } from '../../core/services/paytag.service';
import { Payment } from '../../core/models/api.models';
import { getStatusBadgeClass } from '../../shared/utils/badge.utils';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss'
})
export class PaymentsComponent implements OnInit {
  private paytagService = inject(PaytagService);

  payments = signal<Payment[]>([]);
  isLoading = signal(true);

  // Utility functions
  getStatusBadgeClass = getStatusBadgeClass;

  ngOnInit(): void {
    this.loadPayments();
  }

  private async loadPayments(): Promise<void> {
    // First ensure we have the PayTag loaded
    let payTag = this.paytagService.currentPayTag();
    
    if (!payTag) {
      this.isLoading.set(true);
      try {
        const loadedPayTag = await this.paytagService.loadUserPayTag().toPromise();
        if (!loadedPayTag) {
          this.isLoading.set(false);
          return;
        }
        payTag = loadedPayTag;
      } catch (error) {
        console.error('Error loading PayTag:', error);
        this.isLoading.set(false);
        return;
      }
    }

    this.isLoading.set(true);
    this.paytagService.getPayTagPayments(payTag.handle, 50).subscribe({
      next: (data) => {
        this.isLoading.set(false);
        this.payments.set(data.payments);
      },
      error: (error) => {
        console.error('Error loading payments:', error);
        this.isLoading.set(false);
      }
    });
  }

  formatAmount(amount: string): string {
    const value = parseFloat(amount) / 1e6;
    return value.toFixed(2);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getBlockExplorerUrl(txHash: string, chain: string): string {
    const explorers: Record<string, string> = {
      'BASE': 'https://basescan.org',
      'BASE-SEPOLIA': 'https://sepolia.basescan.org',
      'ETH': 'https://etherscan.io',
      'ETH-SEPOLIA': 'https://sepolia.etherscan.io',
      'ETHEREUM': 'https://etherscan.io',
      'ETHEREUM_SEPOLIA': 'https://sepolia.etherscan.io'
    };
    
    const baseUrl = explorers[chain] || explorers['BASE'];
    return `${baseUrl}/tx/${txHash}`;
  }

  goToDashboard(): void {
    window.location.href = '/app';
  }
}
