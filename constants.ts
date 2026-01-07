import type { ChainConfig, ChainId, PopularToken } from './types';

export const POPULAR_TOKENS: Record<ChainId, PopularToken[]> = {
  eth: [
    { symbol: 'USDC', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
    { symbol: 'Tether (USDT)', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
    { symbol: 'Dai (DAI)', address: '0x6B175474E89094C44Da98b954EedeAC495271d0F' },
    { symbol: 'PayPal USD (PYUSD)', address: '0x6c3eA9036406852006290770BEdFcAbA0e23A0e8' },
    { symbol: 'First Digital USD (FDUSD)', address: '0xc5f0f2660722e5E19aA115f8a213a7788b1f4370' },
  ],
  base: [
    { symbol: 'USDC', address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bda02913' },
    { symbol: 'JPM Coin', address: '0x425439509a21980839A81084B6559D28646B1424' },
    { symbol: 'Dai (DAI)', address: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb' },
  ],
};

export const CHAINS: Record<ChainId, ChainConfig> = {
  eth: {
    id: "eth",
    name: "Ethereum",
    chainIdNumber: 1,
    explorerBaseUrl: "https://etherscan.io",
  },
  base: {
    id: "base",
    name: "Base",
    chainIdNumber: 8453,
    explorerBaseUrl: "https://basescan.org",
  },
};