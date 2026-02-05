import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PaytagService } from '../../../core/services/paytag.service';
import { PayTag } from '../../../core/models/api.models';
import * as QRCode from 'qrcode';

@Component({
  selector: 'app-paytag-public',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paytag-public.component.html',
  styleUrl: './paytag-public.component.scss'
})
export class PaytagPublicComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private paytagService = inject(PaytagService);

  payTag = signal<PayTag | null>(null);
  isLoading = signal(true);
  notFound = signal(false);
  linkCopied = signal(false);
  addressCopied = signal(false);
  canShare = signal(false);

  ngOnInit(): void {
    // Check if Web Share API is available
    this.canShare.set(!!navigator.share);

    // Get handle from route params
    this.route.params.subscribe(params => {
      const handle = params['handle'];
      if (handle) {
        this.loadPayTag(handle);
      }
    });
  }

  private loadPayTag(handle: string): void {
    this.isLoading.set(true);
    this.notFound.set(false);

    this.paytagService.getPayTagByHandle(handle).subscribe({
      next: (payTag) => {
        this.isLoading.set(false);
        this.payTag.set(payTag);
        this.generateQRCode();
      },
      error: (error) => {
        this.isLoading.set(false);
        if (error.status === 404) {
          this.notFound.set(true);
        }
      }
    });
  }

  private async generateQRCode(): Promise<void> {
    const payTag = this.payTag();
    if (!payTag) return;

    try {
      // Use ethereum: prefix with wallet address and Sepolia chain ID (11155111)
      // This ensures wallets send on the correct network
      const ethereumUri = `ethereum:${payTag.walletAddress}@11155111 `;

      setTimeout(async () => {
        const canvas = document.querySelector('canvas');
        if (canvas) {
          await QRCode.toCanvas(canvas, ethereumUri, {
            width: 250,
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
    const handle = `${this.payTag()?.handle}.paytag.base.eth`;
    if (!handle) return;
    const url = handle;
    navigator.clipboard.writeText(url).then(() => {
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 2000);
    });
  }

  copyAddress(): void {
    const address = this.payTag()?.walletAddress;
    if (!address) return;

    navigator.clipboard.writeText(address).then(() => {
      this.addressCopied.set(true);
      setTimeout(() => this.addressCopied.set(false), 2000);
    });
  }

  share(): void {
    const payTag = this.payTag();
    if (!payTag || !navigator.share) return;

    const url = window.location.href;
    const text = `Send me crypto using my PayTag: ${payTag.handle}.paytag.base.eth`;

    navigator.share({
      title: `${payTag.handle}'s PayTag`,
      text,
      url
    }).catch(() => {
      // Fallback to copy
      this.copyLink();
    });
  }
}
