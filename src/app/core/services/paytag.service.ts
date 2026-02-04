import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap, catchError, of, map } from 'rxjs';
import { createPublicClient, http, Address, erc20Abi, formatUnits } from 'viem';
import { base, baseSepolia } from 'viem/chains';
import { ApiService } from './api.service';
import { 
  PayTag, 
  CreatePayTagRequest, 
  PayTagPayments, 
  WalletBalance 
} from '../models/api.models';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PaytagService {
  private apiService = inject(ApiService);

  // Signal for current user's PayTag
  currentPayTag = signal<PayTag | null>(null);

  /**
   * Get PayTag by handle (public)
   */
  getPayTagByHandle(handle: string): Observable<PayTag> {
    return this.apiService.get<PayTag>(`/v1/paytags/${handle}`);
  }

  /**
   * Get PayTag payments (public)
   */
  getPayTagPayments(handle: string, limit: number = 10): Observable<PayTagPayments> {
    return this.apiService.get<PayTagPayments>(`/v1/paytags/${handle}/payments?limit=${limit}`);
  }

  /**
   * Get PayTag wallet balance (public)
   * Uses viem to fetch real on-chain balances
   */
  async getPayTagBalance(handle: string) {
    try {
      // First get the PayTag to get the wallet address
      const payTag = await this.getPayTagByHandle(handle).toPromise();
      
      if (!payTag) {
        throw new Error('PayTag not found');
      }

            
      // Fetch on-chain balances
      const balances = await this.fetchOnChainBalances(payTag.walletAddress as Address);
      console.log('Fetching balances for:', payTag.walletAddress, balances);
      return {
        walletAddress: payTag.walletAddress,
        balances
      };
    } catch (error) {
      console.error('Error fetching balances:', error);
      return {
        walletAddress: '',
        balances: []
      };
    }
  }

  /**
   * Fetch on-chain balances for all configured assets and chains
   */
  private async fetchOnChainBalances(walletAddress: Address) {
    const balances = [];
    
    const chains = [
      { 
        chain: baseSepolia, 
        key: 'BASE_SEPOLIA',
        name: 'Base Sepolia'
      },
      { 
        chain: base, 
        key: 'BASE',
        name: 'Base'
      }
    ];

    // Fetch balances for each chain
    for (const { chain, key, name } of chains) {
      const client = createPublicClient({
        chain,
        transport: http()
      });

      // Fetch balances for each asset
      for (const [assetSymbol, addresses] of Object.entries(environment.assets)) {
        const assetAddress = (addresses as any)[key];
        
        if (!assetAddress) continue;

        try {
          let balance: bigint;
          let decimals: number;

          // Check if it's native asset (zero address)
          if (assetAddress === '0x0000000000000000000000000000000000000000') {
            // Native ETH
            balance = await client.getBalance({ address: walletAddress });
            decimals = 18;
          } else {
            // ERC20 token
            const [tokenBalance, tokenDecimals] = await Promise.all([
              client.readContract({
                address: assetAddress as Address,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [walletAddress]
              }),
              client.readContract({
                address: assetAddress as Address,
                abi: erc20Abi,
                functionName: 'decimals'
              })
            ]);
            balance = tokenBalance as bigint;
            decimals = tokenDecimals as number;
          }

          // Only include non-zero balances
          if (balance > 0n) {
            balances.push({
              token: {
                id: assetAddress,
                blockchain: key,
                name: assetSymbol === 'ETH' ? 'Ethereum' : 'USD Coin',
                symbol: assetSymbol,
                decimals
              },
              amount: formatUnits(balance, decimals)
            });
          }
        } catch (error) {
          console.error(`Error fetching ${assetSymbol} balance on ${name}:`, error);
        }
      }
    }

    return balances;
  }

  /**
   * Create new PayTag (authenticated)
   */
  createPayTag(request: CreatePayTagRequest): Observable<PayTag> {
    return this.apiService.post<PayTag>('/v1/paytags', request)
      .pipe(
        tap(payTag => {
          this.currentPayTag.set(payTag);
          // Store handle in localStorage for future retrieval
          if (typeof window !== 'undefined') {
            localStorage.setItem('paytag_handle', payTag.handle);
          }
        })
      );
  }

  /**
   * Update PayTag (authenticated)
   */
  updatePayTag(handle: string, displayName: string): Observable<PayTag> {
    return this.apiService.patch<PayTag>(`/v1/paytags/${handle}`, { displayName })
      .pipe(
        tap(payTag => this.currentPayTag.set(payTag))
      );
  }

  /**
   * Get user's PayTags (authenticated)
   */
  getMyPayTags(): Observable<{ paytags: PayTag[] }> {
    return this.apiService.get<{ paytags: PayTag[] }>('/v1/paytags/me')
      .pipe(
        tap(response => {
          // Set the first PayTag as current (users can only have one for now)
          if (response.paytags.length > 0) {
            this.currentPayTag.set(response.paytags[0]);
            // Store handle in localStorage
            if (typeof window !== 'undefined') {
              localStorage.setItem('paytag_handle', response.paytags[0].handle);
            }
          }
        })
      );
  }

  /**
   * Check if handle is available
   */
  checkHandleAvailability(handle: string): Observable<{ available: boolean; handle: string }> {
    return this.apiService.get<{ available: boolean; handle: string }>(`/v1/paytags/check/${handle}`);
  }

  /**
   * Load user's PayTag from backend (preferred) or localStorage fallback
   */
  loadUserPayTag(): Observable<PayTag | null> {
    return this.getMyPayTags().pipe(
      tap(response => {
        if (response.paytags.length > 0) {
          this.currentPayTag.set(response.paytags[0]);
        }
      }),
      catchError(() => {
        // Fallback to localStorage if endpoint fails
        if (typeof window !== 'undefined') {
          const handle = localStorage.getItem('paytag_handle');
          if (handle) {
            return this.getPayTagByHandle(handle).pipe(
              tap(payTag => this.currentPayTag.set(payTag)),
              catchError(() => {
                localStorage.removeItem('paytag_handle');
                return of(null);
              })
            );
          }
        }
        return of(null);
      }),
      map(response => {
        if (response && 'paytags' in response) {
          return response.paytags.length > 0 ? response.paytags[0] : null;
        }
        return response as PayTag | null;
      })
    );
  }
}



