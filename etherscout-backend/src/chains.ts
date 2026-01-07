import type { ChainConfig, ChainId } from './types';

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
