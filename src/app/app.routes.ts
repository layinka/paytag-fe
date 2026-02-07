import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'auth',
    loadComponent: () => import('./pages/auth/email-login/email-login.component').then(m => m.EmailLoginComponent)
  },
  {
    path: 'auth/verify',
    loadComponent: () => import('./pages/auth/verify-otp/verify-otp.component').then(m => m.VerifyOtpComponent)
  },
  {
    path: 'app',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'create',
        loadComponent: () => import('./pages/dashboard/create-paytag/create-paytag.component').then(m => m.CreatePaytagComponent)
      },
      {
        path: 'payments',
        loadComponent: () => import('./pages/payments/payments.component').then(m => m.PaymentsComponent)
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent)
      }
    ]
  },
  {
    path: 'receipt/:id',
    loadComponent: () => import('./pages/receipt/receipt.component').then(m => m.ReceiptComponent)
  },
  {
    path: ':handle',
    loadComponent: () => import('./pages/dashboard/paytag-public/paytag-public.component').then(m => m.PaytagPublicComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
