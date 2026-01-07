
import type { TransferQuery, TransferEvent } from '../types';
import { CHAINS } from '../constants';

const generateRandomAddress = () => `0x${[...Array(40)].map(() => Math.floor(Math.random() * 16).toString(16)).join('')}`;

const generateMockTransfer = (query: TransferQuery, index: number): TransferEvent => {
  const chainConfig = CHAINS[query.chain];
  const from = query.walletAddress && index % 2 === 0 ? query.walletAddress : generateRandomAddress();
  const to = query.walletAddress && index % 2 !== 0 ? query.walletAddress : generateRandomAddress();
  const valueRaw = (BigInt(Math.floor(Math.random() * 1e8)) * BigInt(1e10)).toString();
  const blockNumber = 19000000 - index * 10;
  const txHash = `0x${[...Array(64)].map(() => Math.floor(Math.random() * 16).toString(16)).join('')}`;

  return {
    chain: query.chain,
    tokenAddress: query.tokenAddress,
    txHash,
    blockNumber,
    timestamp: Math.floor(Date.now() / 1000) - index * 60,
    from,
    to,
    valueRaw,
    valueFormatted: (parseFloat(valueRaw) / 1e6).toFixed(4),
    symbol: query.chain === 'eth' ? 'USDC' : 'USDC',
    explorerUrl: `${chainConfig.explorerBaseUrl}/tx/${txHash}`,
  };
};

export const getRecentTransfers = (query: TransferQuery): Promise<TransferEvent[]> => {
  return new Promise((resolve, reject) => {
    console.log("Fetching mock transfers for query:", query);

    // Simulate API delay
    setTimeout(() => {
      if (query.tokenAddress.toLowerCase() === '0xinvalid') {
        reject(new Error("Invalid token address provided."));
        return;
      }
      if (!/^(0x)?[0-9a-f]{40}$/i.test(query.tokenAddress)) {
        reject(new Error("Token address format is incorrect."));
        return;
      }
       if (query.walletAddress && !/^(0x)?[0-9a-f]{40}$/i.test(query.walletAddress)) {
        reject(new Error("Wallet address format is incorrect."));
        return;
      }

      const limit = query.limit || 25;
      const transfers = Array.from({ length: limit }, (_, i) => generateMockTransfer(query, i));
      resolve(transfers);
    }, 1000 + Math.random() * 500);
  });
};
