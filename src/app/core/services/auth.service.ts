import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthResponse, OtpStartResponse, User } from '../models/api.models';

const TOKEN_KEY = 'paytag_auth_token';
const USER_KEY = 'paytag_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiService = inject(ApiService);
  private router = inject(Router);

  // Signals for auth state
  private tokenSignal = signal<string | null>(this.getStoredToken());
  private userSignal = signal<User | null>(this.getStoredUser());

  // Computed signals
  token = this.tokenSignal.asReadonly();
  user = this.userSignal.asReadonly();
  isAuthenticated = computed(() => !!this.tokenSignal());

  constructor() {
    // Restore session on init
    this.restoreSession();
  }

  /**
   * Start OTP authentication flow
   */
  startAuth(email: string): Observable<OtpStartResponse> {
    return this.apiService.post<OtpStartResponse>('/v1/auth/user/start', { email });
  }

  /**
   * Verify OTP and complete authentication
   */
  verifyOtp(email: string, code: string): Observable<AuthResponse> {
    return this.apiService.post<AuthResponse>('/v1/auth/user/verify', { email, code })
      .pipe(
        tap(response => {
          this.setSession(response);
        })
      );
  }

  /**
   * Set user session
   */
  private setSession(authResponse: AuthResponse): void {
    // Store in memory
    this.tokenSignal.set(authResponse.token);
    this.userSignal.set(authResponse.user);

    // Store in localStorage
    localStorage.setItem(TOKEN_KEY, authResponse.token);
    localStorage.setItem(USER_KEY, JSON.stringify(authResponse.user));
  }

  /**
   * Restore session from localStorage
   */
  private restoreSession(): void {
    const token = this.getStoredToken();
    const user = this.getStoredUser();

    if (token && user) {
      this.tokenSignal.set(token);
      this.userSignal.set(user);
    }
  }

  /**
   * Get stored token from localStorage
   */
  private getStoredToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(TOKEN_KEY);
    }
    return null;
  }

  /**
   * Get stored user from localStorage
   */
  private getStoredUser(): User | null {
    if (typeof window !== 'undefined') {
      const userJson = localStorage.getItem(USER_KEY);
      return userJson ? JSON.parse(userJson) : null;
    }
    return null;
  }

  /**
   * Logout user
   */
  logout(): void {
    // Clear signals
    this.tokenSignal.set(null);
    this.userSignal.set(null);

    // Clear localStorage
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    // Redirect to landing
    this.router.navigate(['/']);
  }

  /**
   * Get current auth token
   */
  getToken(): string | null {
    return this.tokenSignal();
  }
}
