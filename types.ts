
export type ChainId = "eth" | "base";

export interface PopularToken {
  symbol: string;
  address: string;
}

export interface ChainConfig {
  id: ChainId;
  name: string;
  chainIdNumber: number;
  explorerBaseUrl: string;
}

export interface TransferQuery {
  chain: ChainId;
  tokenAddress: string;
  walletAddress?: string;
  fromBlock?: number;
  toBlock?: 'latest' | number;
  limit?: number;
}

export interface SearchProgress {
  blocksScanned: number;
  maxBlocks: number;
  foundCount: number;
  status: string;
}

export interface TransferEvent {
  chain: ChainId;
  tokenAddress: string;
  txHash: string;
  blockNumber: number;
  timestamp: number; // Unix timestamp in seconds
  from: string;
  to: string;
  valueRaw: string;
  valueFormatted: string;
  symbol?: string;
  explorerUrl: string;
}

export interface ApiUrls {
  ethHttpUrl: string;
  baseHttpUrl: string;
  ankrEthHttpUrl?: string;
  ankrBaseHttpUrl?: string;
}
