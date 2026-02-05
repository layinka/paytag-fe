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

export interface HandleAvailabilityResponse {
  available: boolean;
  handle: string;
  reasons?: {
    inDatabase: boolean;
    ensSubdomainExists: boolean;
  };
}

// Payment Models
export interface Payment {
  id: string;
  amount: string;
  asset: string;
  chain: string;
  txHash: string;
  status: 'completed' | 'pending' | 'failed';
  receiptPublicId?: string | null;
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
  paytagName: string;
  displayName: string | null;
  receiverAddress: string;
  chain: string;
  assetIn: string;
  amountIn: string;
  amountUSDC: string;
  txHash: string;
  fromAddress: string | null;
  blockTimestamp: string | null;
  status: string;
  explorerUrl: string | null;
  circleTransferId: string | null;
  walrusBlobId: string | null;
  walrusUrl: string | null;
  receiptHash: string | null;
  createdAt: string;
}

// Error Models
export interface ApiError {
  error: string;
  message: string;
}
