# PayTag Frontend

Modern Angular 21 frontend for the PayTag Web3 payments platform.

## Features

- 🔐 **Email + OTP Authentication**
- 🏷️ **PayTag Creation & Management**
- 💰 **Real-time Balance Tracking**
- 📱 **Mobile-First Responsive Design**
- 🎨 **Modern Fintech UI**
- ⚡ **Signals-First Architecture**
- 🔄 **QR Code Generation**
- 📊 **Payment History**
- 🧾 **Receipt System**

## Tech Stack

- **Angular 21** - Latest standalone components
- **TypeScript** - Strict mode enabled
- **Bootstrap 5.3** - Responsive design system
- **ng-bootstrap** - Native Bootstrap components
- **ngx-spinner** - Loading indicators
- **QRCode** - QR code generation
- **Signals** - Reactive state management

## Prerequisites

- Node.js 18+ and npm
- Angular CLI 21+

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Update `src/environments/environment.development.ts` with your backend URL:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000'
};
```

### 3. Run Development Server

```bash
npm start
```

Navigate to `http://localhost:4200/`

### 4. Build for Production

```bash
npm run build
```

Build artifacts will be stored in the `dist/` directory.

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── guards/        # Route guards
│   │   ├── interceptors/  # HTTP interceptors
│   │   ├── models/        # TypeScript interfaces
│   │   └── services/      # Business logic services
│   ├── pages/            # Feature pages/routes
│   │   ├── auth/         # Authentication flows
│   │   ├── dashboard/    # User dashboard
│   │   ├── landing/      # Landing page
│   │   ├── payments/     # Payment history
│   │   └── receipt/      # Receipt viewer
│   ├── shared/
│   │   └── components/   # Reusable components
│   ├── app.component.ts
│   ├── app.config.ts
│   └── app.routes.ts
├── environments/         # Environment configs
└── styles/
    └── theme.css        # Custom theme
```

## Key Features

### Authentication

- Email-based OTP login
- JWT token management
- Auto session restoration
- Auth guard for protected routes

### PayTag Management

- Create unique PayTag handles
- Real-time availability checking
- Display name customization
- QR code generation
- Public shareable pages

### Payment Tracking

- View all received payments
- Filter by asset type
- Transaction explorer links
- Receipt generation

### Design System

Custom CSS variables for consistent theming:
- Primary: Deep Indigo (#4f46e5)
- Accent: Emerald (#10b981)
- Modern, accessible UI components
- Mobile-first responsive design

## API Integration

The frontend communicates with the backend via these endpoints:

### Public
- `GET /v1/paytags/:handle` - Get PayTag details
- `GET /v1/paytags/:handle/payments` - Get payments
- `GET /v1/paytags/:handle/balance` - Get wallet balance
- `GET /v1/paytags/check/:handle` - Check handle availability
- `GET /v1/receipts/:receiptPublicId` - Get receipt

### User Auth
- `POST /v1/auth/user/start` - Start OTP flow
- `POST /v1/auth/user/verify` - Verify OTP

### Protected
- `GET /v1/paytags/me` - Get user's PayTags
- `POST /v1/paytags` - Create PayTag
- `PATCH /v1/paytags/:handle` - Update PayTag

## State Management

Uses Angular Signals for reactive state:

```typescript
// Services expose computed signals
const isAuthenticated = authService.isAuthenticated();
const currentUser = authService.user();
const payTag = paytagService.currentPayTag();
```

## Scripts

- `npm start` - Start dev server
- `npm run build` - Build for production
- `npm run watch` - Build with file watching
- `npm test` - Run unit tests
- `npm run lint` - Lint code

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Development Notes

### Adding New Pages

1. Create component in `src/app/pages/`
2. Add route in `app.routes.ts`
3. Apply auth guard if needed

### Styling

- Use Bootstrap utilities first
- Custom styles in component or theme.css
- Follow CSS variable naming convention

### API Calls

Always use the `ApiService` for HTTP requests:

```typescript
this.apiService.get<PayTag>('/v1/paytags/handle')
```

Interceptor automatically adds auth token.

## Troubleshooting

### CORS Errors
Ensure backend CORS is configured to allow your frontend origin.

### Build Errors
Clear node_modules and reinstall:
```bash
rm -rf node_modules package-lock.json
npm install
```

## Future Enhancements

- [ ] Wallet Connect integration
- [ ] Send payments via PayTag
- [ ] Withdraw to bank account
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Payment notifications

## License

MIT
