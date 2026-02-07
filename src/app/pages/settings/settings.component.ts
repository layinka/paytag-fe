import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { lastValueFrom } from 'rxjs';

interface UserSettings {
  autoswapEnabled: boolean;
  autoswapSlippageBps: number;
  autoswapMaxGasGwei: number | null;
  autoswapMinAmountWei: string | null;
  limits: {
    minSlippageBps: number;
    maxSlippageBps: number;
    maxEthPerSwap: string;
  };
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent implements OnInit {
  settings = signal<UserSettings>({
    autoswapEnabled: false,
    autoswapSlippageBps: 50,
    autoswapMaxGasGwei: null,
    autoswapMinAmountWei: null,
    limits: {
      minSlippageBps: 5,
      maxSlippageBps: 300,
      maxEthPerSwap: '0.25'
    }
  });

  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadSettings();
  }

  async loadSettings() {
    try {
      this.loading.set(true);
      this.error.set(null);

      const response = await lastValueFrom(this.apiService.get<UserSettings>('/v1/me/settings'));
      this.settings.set(response);
    } catch (err: any) {
      console.error('Failed to load settings:', err);
      this.error.set(err.message || 'Failed to load settings');
      
      // If unauthorized, redirect to login
      if (err.status === 401) {
        this.router.navigate(['/auth/login']);
      }
    } finally {
      this.loading.set(false);
    }
  }

  toggleAutoswap(event: Event) {
    const target = event.target as HTMLInputElement;
    this.settings.update(s => ({
      ...s,
      autoswapEnabled: target.checked
    }));
  }

  updateSlippage(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = parseInt(target.value, 10);
    
    if (!isNaN(value)) {
      this.settings.update(s => ({
        ...s,
        autoswapSlippageBps: value
      }));
    }
  }

  updateMinAmount(event: Event) {
    const target = event.target as HTMLInputElement;
    const ethValue = target.value.trim();
    
    // Convert ETH to wei
    let weiValue: string | null = null;
    if (ethValue && ethValue !== '0') {
      try {
        const eth = parseFloat(ethValue);
        if (!isNaN(eth) && eth > 0) {
          weiValue = (BigInt(Math.floor(eth * 1e18))).toString();
        }
      } catch (err) {
        console.warn('Invalid ETH amount:', ethValue);
      }
    }
    
    this.settings.update(s => ({
      ...s,
      autoswapMinAmountWei: weiValue
    }));
  }

  getMinAmountEth(): string {
    const wei = this.settings().autoswapMinAmountWei;
    if (!wei) return '';
    
    try {
      const ethValue = Number(BigInt(wei)) / 1e18;
      return ethValue.toString();
    } catch {
      return '';
    }
  }

  async saveSettings(event: Event) {
    event.preventDefault();
    
    try {
      this.saving.set(true);
      this.error.set(null);
      this.successMessage.set(null);

      const currentSettings = this.settings();
      
      const response = await lastValueFrom(this.apiService.patch<{
        message: string;
        settings: UserSettings;
      }>('/v1/me/settings', {
        autoswapEnabled: currentSettings.autoswapEnabled,
        autoswapSlippageBps: currentSettings.autoswapSlippageBps,
        autoswapMaxGasGwei: currentSettings.autoswapMaxGasGwei,
        autoswapMinAmountWei: currentSettings.autoswapMinAmountWei
      }));

      // Update with server response
      this.settings.update(s => ({
        ...s,
        ...response.settings
      }));

      this.successMessage.set('Settings saved successfully! 🎉');
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        this.successMessage.set(null);
      }, 3000);
    } catch (err: any) {
      console.error('Failed to save settings:', err);
      this.error.set(err.message || 'Failed to save settings');
    } finally {
      this.saving.set(false);
    }
  }
}
