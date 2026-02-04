import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaytagService } from '../../core/services/paytag.service';
import { Payment } from '../../core/models/api.models';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss'
})
export class PaymentsComponent implements OnInit {
  private paytagService = inject(PaytagService);

  payments = signal<Payment[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadPayments();
  }

  private loadPayments(): void {
    const payTag = this.paytagService.currentPayTag();
    if (!payTag) {
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.paytagService.getPayTagPayments(payTag.handle, 50).subscribe({
      next: (data) => {
        this.isLoading.set(false);
        this.payments.set(data.payments);
      },
      error: () => {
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

  getBlockExplorerUrl(txHash: string): string {
    return `https://basescan.org/tx/${txHash}`;
  }

  goToDashboard(): void {
    window.location.href = '/app';
  }
}
