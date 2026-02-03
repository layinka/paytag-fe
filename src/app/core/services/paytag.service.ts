import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap, catchError, of, map } from 'rxjs';
import { ApiService } from './api.service';
import { 
  PayTag, 
  CreatePayTagRequest, 
  PayTagPayments, 
  WalletBalance 
} from '../models/api.models';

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
   */
  getPayTagBalance(handle: string): Observable<WalletBalance> {
    return this.apiService.get<WalletBalance>(`/v1/paytags/${handle}/balance`);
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



