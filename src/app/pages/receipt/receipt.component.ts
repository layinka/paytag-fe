import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ReceiptService } from '../../core/services/receipt.service';
import { Receipt } from '../../core/models/api.models';
import { getStatusBadgeClass } from '../../shared/utils/badge.utils';

@Component({
  selector: 'app-receipt',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './receipt.component.html',
  styleUrl: './receipt.component.scss'
})
export class ReceiptComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private receiptService = inject(ReceiptService);

  receipt = signal<Receipt | null>(null);
  isLoading = signal(true);
  notFound = signal(false);
  txHashCopied = signal(false);
  blobIdCopied = signal(false);
  hashCopied = signal(false);

  // Utility functions
  getStatusBadgeClass = getStatusBadgeClass;

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      const receiptId = params['id'];
      if (receiptId) {
        this.loadReceipt(receiptId);
      }
    });
  }

  private loadReceipt(receiptId: string): void {
    this.isLoading.set(true);
    this.notFound.set(false);

    this.receiptService.getReceiptByPublicId(receiptId).subscribe({
      next: (receipt) => {
        this.isLoading.set(false);
        this.receipt.set(receipt);
      },
      error: (error) => {
        this.isLoading.set(false);
        if (error.status === 404) {
          this.notFound.set(true);
        }
      }
    });
  }

  formatAmount(amount: string): string {
    const value = parseFloat(amount);
    return value.toFixed(2);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  truncateAddress(address: string): string {
    if (address.length <= 13) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  copyTxHash(): void {
    const txHash = this.receipt()?.txHash;
    if (!txHash) return;

    navigator.clipboard.writeText(txHash).then(() => {
      this.txHashCopied.set(true);
      setTimeout(() => this.txHashCopied.set(false), 2000);
    });
  }

  copyBlobId(): void {
    const blobId = this.receipt()?.walrusBlobId;
    if (!blobId) return;

    navigator.clipboard.writeText(blobId).then(() => {
      this.blobIdCopied.set(true);
      setTimeout(() => this.blobIdCopied.set(false), 2000);
    });
  }

  copyHash(): void {
    const hash = this.receipt()?.receiptHash;
    if (!hash) return;

    navigator.clipboard.writeText(hash).then(() => {
      this.hashCopied.set(true);
      setTimeout(() => this.hashCopied.set(false), 2000);
    });
  }



  printReceipt(): void {
    window.print();
  }
}
