import { zeroAddress } from "viem";

export const environment = {
  production: true,
  apiUrl: 'https://api.paytag.io',
  assets: {
    EURC: {
      BASE_SEPOLIA: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      BASE: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      ETHEREUM: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // For reference, not used on Base
      ETHEREUM_SEPOLIA: '0x08210F9170F89Ab7658F0B5E3fF39b0E03C594D4'
    },
    USDC: {
      BASE_SEPOLIA: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      BASE: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      ETHEREUM: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // For reference, not used on Base
      ETHEREUM_SEPOLIA: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238'
    },
    ETH: {
      BASE_SEPOLIA: zeroAddress, // Native ETH
      BASE: zeroAddress, // Native ETH
      ETHEREUM_SEPOLIA: zeroAddress, // Native ETH
      ETHEREUM: zeroAddress, // Native ETH
    }
  }
};
