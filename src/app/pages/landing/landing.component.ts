import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import * as QRCode from 'qrcode';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent {
  private router = inject(Router);
  private authService = inject(AuthService);

  private exampleNames = [
    'adam', 'eve', 'jack', 'jill', 'femi', 'kemi', 
    'asher', 'solomon', 'elon', 'kiki', 'emeka', 
    'hassan', 'mohammed', 'lupita'
  ];

  examplePayTag: string;
  qrCodeDataUrl: string = '';

  constructor() {
    // Randomly select a name when the component is created
    const randomIndex = Math.floor(Math.random() * this.exampleNames.length);
    this.examplePayTag = this.exampleNames[randomIndex];
    this.generateQRCode();
  }

  async generateQRCode(): Promise<void> {
    try {
      // Generate QR code with ethereum: prefix so crypto wallets can scan it
      const ensAddress = `${this.examplePayTag}.paytag.base.eth`;
      // this.qrCodeDataUrl = await QRCode.toDataURL(`ethereum:${ensAddress}`, {
      //   width: 120,
      //   margin: 1,
      //   color: {
      //     dark: '#1f2937',
      //     light: '#ffffff'
      //   }
      // });
      this.qrCodeDataUrl = await QRCode.toDataURL(`ethereum:paytag.base.eth`, {
        width: 120,
        margin: 1,
        color: {
          dark: '#1f2937',
          light: '#ffffff'
        }
      });
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  }

  getStarted(): void {
    // Check if user is already authenticated
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/app']);
    } else {
      this.router.navigate(['/auth']);
    }
  }
}
