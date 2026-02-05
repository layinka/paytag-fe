import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap, catchError, of, map } from 'rxjs';
import { createPublicClient, http, Address, erc20Abi, formatUnits, zeroAddress } from 'viem';
import { base, baseSepolia, mainnet, sepolia } from 'viem/chains';
import { ApiService } from './api.service';
import { 
  PayTag, 
  CreatePayTagRequest, 
  PayTagPayments, 
  WalletBalance,
  HandleAvailabilityResponse
} from '../models/api.models';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PaytagService {
  private apiService = inject(ApiService);

  // Signal for current user's PayTag
  currentPayTag = signal<PayTag | null>(null);

  // Balance cache configuration
  private readonly BALANCE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes (configurable)
  private readonly BALANCE_CACHE_KEY_PREFIX = 'paytag_balance_cache_';

  // Pre-configured viem clients for each chain
  private clients = {
    BASE_SEPOLIA: createPublicClient({ chain: baseSepolia, transport: http() }),
    BASE: createPublicClient({ chain: base, transport: http() }),
    ETHEREUM: createPublicClient({ chain: mainnet, transport: http() }),
    ETHEREUM_SEPOLIA: createPublicClient({ chain: sepolia, transport: http() })
  };

  /**
   * Get PayTag by handle (public)
   */
  getPayTagByHandle(handle: string): Observable<PayTag> {
    return this.apiService.get<PayTag>(`/v1/paytags/${handle}`);
  }

  /**
   * Clear balance cache for a specific wallet address or all caches
   */
  clearBalanceCache(walletAddress?: Address): void {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return;
    }

    try {
      if (walletAddress) {
        // Clear cache for specific address
        const cacheKey = `${this.BALANCE_CACHE_KEY_PREFIX}${walletAddress.toLowerCase()}`;
        sessionStorage.removeItem(cacheKey);
      } else {
        // Clear all balance caches
        const keys = Object.keys(sessionStorage);
        keys.forEach(key => {
          if (key.startsWith(this.BALANCE_CACHE_KEY_PREFIX)) {
            sessionStorage.removeItem(key);
          }
        });
      }
    } catch (error) {
      console.error('Error clearing balance cache:', error);
    }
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
   * Optimized to query all chains and assets in parallel
   */
  /**
   * Get cached balance for a wallet address
   */
  private getCachedBalance(walletAddress: Address): any[] | null {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return null;
    }

    try {
      const cacheKey = `${this.BALANCE_CACHE_KEY_PREFIX}${walletAddress.toLowerCase()}`;
      const cached = sessionStorage.getItem(cacheKey);
      
      if (!cached) return null;

      const { balances, timestamp, address } = JSON.parse(cached);
      
      // Verify the cached data is for the correct address (security check)
      if (address.toLowerCase() !== walletAddress.toLowerCase()) {
        console.warn('Cache address mismatch, clearing cache');
        sessionStorage.removeItem(cacheKey);
        return null;
      }

      // Check if cache is still valid
      const now = Date.now();
      if (now - timestamp < this.BALANCE_CACHE_TTL_MS) {
        return balances;
      }

      // Cache expired, remove it
      sessionStorage.removeItem(cacheKey);
      return null;
    } catch (error) {
      console.error('Error reading balance cache:', error);
      return null;
    }
  }

  /**
   * Set cached balance for a wallet address
   */
  private setCachedBalance(walletAddress: Address, balances: any[]): void {
    if (typeof window === 'undefined' || !window.sessionStorage) {
      return;
    }

    try {
      const cacheKey = `${this.BALANCE_CACHE_KEY_PREFIX}${walletAddress.toLowerCase()}`;
      const cacheData = {
        address: walletAddress.toLowerCase(),
        balances,
        timestamp: Date.now()
      };
      
      sessionStorage.setItem(cacheKey, JSON.stringify(cacheData));
    } catch (error) {
      console.error('Error writing balance cache:', error);
    }
  }

  private async fetchOnChainBalances(walletAddress: Address) {
    // Check cache first
    const cachedBalances = this.getCachedBalance(walletAddress);
    if (cachedBalances) {
      console.log('Using cached balances for', walletAddress);
      return cachedBalances;
    }

    const chains = [
      { key: 'BASE_SEPOLIA', name: 'Base Sepolia' },
      { key: 'BASE', name: 'Base' },
      { key: 'ETHEREUM', name: 'Ethereum Mainnet' },
      { key: 'ETHEREUM_SEPOLIA', name: 'Ethereum Sepolia' }
    ];

    // Query all chains in parallel
    const chainResults = await Promise.allSettled(
      chains.map(({ key, name }) => this.fetchChainBalances(walletAddress, key, name))
    );

    // Flatten results from all chains
    const balances = chainResults
      .filter((result): result is PromiseFulfilledResult<any[]> => result.status === 'fulfilled')
      .flatMap(result => result.value);

    // Cache the results
    this.setCachedBalance(walletAddress, balances);

    return balances;
  }

  /**
   * Fetch balances for all assets on a single chain in parallel
   */
  private async fetchChainBalances(walletAddress: Address, chainKey: string, chainName: string) {
    const client = this.clients[chainKey as keyof typeof this.clients];
    
    // Query all assets on this chain in parallel
    const assetPromises = Object.entries(environment.assets).map(async ([assetSymbol, addresses]) => {
      const assetAddress = (addresses as any)[chainKey];
      
      if (!assetAddress) return null;

      try {
        let balance: bigint;
        let decimals: number;

        // Check if it's native asset (zero address)
        if (assetAddress === zeroAddress) {
          // Native ETH
          balance = await client.getBalance({ address: walletAddress });
          decimals = 18;
        } else {
          // ERC20 token - fetch balance and decimals in parallel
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

        // Only return non-zero balances
        if (balance > 0n) {
          return {
            token: {
              id: assetAddress,
              blockchain: chainKey,
              name: assetSymbol === 'ETH' ? 'Ethereum' : 'USD Coin',
              symbol: assetSymbol,
              decimals
            },
            amount: formatUnits(balance, decimals)
          };
        }
        return null;
      } catch (error) {
        console.error(`Error fetching ${assetSymbol} balance on ${chainName}:`, error);
        return null;
      }
    });

    const results = await Promise.all(assetPromises);
    return results.filter((r): r is NonNullable<typeof r> => r !== null);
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
  checkHandleAvailability(handle: string): Observable<HandleAvailabilityResponse> {
    return this.apiService.get<HandleAvailabilityResponse>(`/v1/paytags/check/${handle}`);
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



