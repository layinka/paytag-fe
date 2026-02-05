import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap/tooltip';
import { AuthService } from '../../core/services/auth.service';
import { PaytagService } from '../../core/services/paytag.service';
import { PayTag, Payment, Balance } from '../../core/models/api.models';
import { getStatusBadgeClass } from '../../shared/utils/badge.utils';
import * as QRCode from 'qrcode';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, NgbTooltip],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private paytagService = inject(PaytagService);
  private router = inject(Router);
  private spinner = inject(NgxSpinnerService);

  payTag = this.paytagService.currentPayTag;
  hasPayTag = computed(() => !!this.payTag());
  userEmail = computed(() => this.authService.user()?.email || '');
  shareableUrl = computed(() => {
    const handle = this.payTag()?.handle;
    return handle ? `${window.location.origin}/${handle}` : '';
  });

  balances = signal<Balance[]>([]);
  recentPayments = signal<Payment[]>([]);
  isLoadingBalances = signal(false);
  isLoadingPayments = signal(false);
  linkCopied = signal(false);

  // Utility functions
  getStatusBadgeClass = getStatusBadgeClass;

  ngOnInit(): void {
    this.loadPayTag();
  }

  private async loadPayTag(): Promise<void> {
    this.spinner.show();

    this.paytagService.loadUserPayTag().subscribe({
      next: (payTag) => {
        this.spinner.hide();
        
        if (payTag) {
          this.paytagService.currentPayTag.set(payTag);
          
          // Generate QR code
          this.generateQRCode();
          
          // Load balances and payments
          this.loadBalances();
          this.loadRecentPayments();
        } else {
          // No PayTag found
          this.paytagService.currentPayTag.set(null);
        }
      },
      error: (error) => {
        this.spinner.hide();
        // User likely doesn't have a PayTag yet
        this.paytagService.currentPayTag.set(null);
      }
    });
  }

  private async loadBalances() {
    const handle = this.payTag()?.handle;
    if (!handle) return;

    this.isLoadingBalances.set(true);
    try{
      const balanceData = await this.paytagService.getPayTagBalance(handle);
      this.balances.set(balanceData.balances)
    }catch(e){
      console.error('error loading balances:',e);
      
    }
    finally{
      this.isLoadingBalances.set(false);
    }
  }

  private loadRecentPayments(): void {
    const handle = this.payTag()?.handle;
    if (!handle) return;

    this.isLoadingPayments.set(true);
    this.paytagService.getPayTagPayments(handle, 5).subscribe({
      next: (data) => {
        this.isLoadingPayments.set(false);
        this.recentPayments.set(data.payments);
      },
      error: () => {
        this.isLoadingPayments.set(false);
      }
    });
  }

  private async generateQRCode(): Promise<void> {
    const payTag = this.payTag();
    if (!payTag) return;

    try {
      // Use ethereum: prefix with wallet address and Base chain ID (8453)
      // This ensures wallets send on the correct network
      const ethereumUri = `ethereum:${payTag.walletAddress}@11155111`;

      // Wait for next tick to ensure canvas is rendered
      setTimeout(async () => {
        const canvas = document.querySelector('canvas');
        if (canvas) {
          await QRCode.toCanvas(canvas, ethereumUri, {
            width: 200,
            margin: 2,
            color: {
              dark: '#1f2937',
              light: '#ffffff'
            }
          });
        }
      }, 100);
    } catch (error) {
      console.error('QR Code generation failed:', error);
    }
  }

  copyLink(): void {
    const url = this.shareableUrl();
    navigator.clipboard.writeText(url).then(() => {
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 2000);
    });
  }

  sharePayTag(): void {
    const url = this.shareableUrl();
    const text = `Send me crypto using my PayTag: ${url}`;

    if (navigator.share) {
      navigator.share({ title: 'My PayTag', text, url });
    } else {
      this.copyLink();
    }
  }

  formatBalance(amount: string, decimals: number): string {
    const value = parseFloat(amount) / Math.pow(10, decimals);
    return value.toFixed(decimals === 18 ? 4 : 2);
  }

  formatPaymentAmount(amount: string): string {
    const value = parseFloat(amount); // 1e6; // Assuming 6 decimals for USDC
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
}
