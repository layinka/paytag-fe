export const environment = {
  production: false,
  apiUrl: 'http://localhost:3012',
  chains: {
    BASE_SEPOLIA: {
      id: 84532,
      name: 'Base Sepolia',
      rpcUrl: 'https://sepolia.base.org'
    },
    BASE: {
      id: 8453,
      name: 'Base',
      rpcUrl: 'https://mainnet.base.org'
    }
  },
  assets: {
    USDC: {
      BASE_SEPOLIA: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      BASE: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
    },
    ETH: {
      BASE_SEPOLIA: '0x0000000000000000000000000000000000000000', // Native ETH
      BASE: '0x0000000000000000000000000000000000000000' // Native ETH
    }
  }
};
