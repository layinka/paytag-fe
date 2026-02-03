// User Models
export interface User {
  id: string;
  email: string;
  type: string;
  isNewUser: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface OtpStartResponse {
  message: string;
  email: string;
  expiresIn: number;
}

// PayTag Models
export interface PayTag {
  id?: string;
  handle: string;
  displayName: string;
  walletAddress: string;
  walletId?: string;
  status: string;
  createdAt: string;
}

export interface CreatePayTagRequest {
  handle: string;
  displayName?: string;
}

// Payment Models
export interface Payment {
  id: string;
  amount: string;
  asset: string;
  txHash: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface PayTagPayments {
  handle: string;
  payments: Payment[];
}

// Balance Models
export interface TokenInfo {
  id: string;
  blockchain: string;
  name: string;
  symbol: string;
  decimals: number;
}

export interface Balance {
  token?: TokenInfo;
  amount: string;
}

export interface WalletBalance {
  handle: string;
  walletId: string;
  walletAddress: string;
  balances: Balance[];
}

// Receipt Models
export interface Receipt {
  id: string;
  receiptPublicId: string;
  paytagHandle: string;
  displayName: string;
  amountUSDC: string;
  asset: string;
  txHash: string;
  fromAddress: string | null;
  chain: string;
  status: string;
  createdAt: string;
}

// Error Models
export interface ApiError {
  error: string;
  message: string;
}
