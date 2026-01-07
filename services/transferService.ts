
import { ethers } from 'ethers';
import { CHAINS } from '../constants';
import type { TransferQuery, TransferEvent, ApiUrls, ChainId, SearchProgress } from '../types';

/**
 * Global RPC Lock to ensure we NEVER spam the provider with parallel requests.
 */
class RpcQueue {
  private queue: Promise<any> = Promise.resolve();
  private activeCount = 0;

  async enqueue<T>(taskName: string, task: () => Promise<T>): Promise<T> {
    const id = ++this.activeCount;
    const result = this.queue.then(async () => {
      const start = performance.now();
      try {
        const res = await task();
        const duration = (performance.now() - start).toFixed(0);
        console.debug(`[RpcQueue] [ID:${id}] Completed: ${taskName} (${duration}ms)`);
        return res;
      } catch (err) {
        console.error(`[RpcQueue] [ID:${id}] Failed: ${taskName}`, err);
        throw err;
      }
    });
    this.queue = result.catch(() => {});
    return result;
  }
}

const rpcLock = new RpcQueue();

const normalizeAddress = (address: string): string => {
  try {
    return ethers.getAddress(address.trim().toLowerCase());
  } catch (err: any) {
    throw new Error(`Invalid address format: ${address}. ${err.message}`);
  }
};

const createProvider = (chain: ChainId, apiUrls: ApiUrls): ethers.Provider => {
  let url: string | undefined;
  if (chain === 'eth') url = apiUrls.ethHttpUrl;
  else if (chain === 'base') url = apiUrls.baseHttpUrl;

  if (!url) throw new Error(`RPC URL for chain ${chain} is missing.`);
  
  return new ethers.JsonRpcProvider(url, undefined, { staticNetwork: true });
};

const ERC20_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
];
const transferInterface = new ethers.Interface(ERC20_ABI);
const transferEventTopic = transferInterface.getEvent('Transfer')!.topicHash;

const tokenMetadataCache = new Map<string, { decimals: number; symbol: string }>();
const blockCache = new Map<number, number>();

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function getTokenMetadata(tokenAddress: string, provider: ethers.Provider) {
  const normalized = normalizeAddress(tokenAddress);
  const network = await provider.getNetwork();
  const cacheKey = `${network.chainId}:${normalized}`;
  if (tokenMetadataCache.has(cacheKey)) return tokenMetadataCache.get(cacheKey)!;

  try {
    const metadata = await rpcLock.enqueue(`getTokenMetadata(${normalized})`, async () => {
      const contract = new ethers.Contract(normalized, ERC20_ABI, provider);
      const [decimals, symbol] = await Promise.all([
        contract.decimals().catch(() => 18),
        contract.symbol().catch(() => 'TOKEN'),
      ]);
      return { decimals: Number(decimals), symbol: String(symbol) };
    });
    tokenMetadataCache.set(cacheKey, metadata);
    return metadata;
  } catch {
    return { decimals: 18, symbol: 'TOKEN' };
  }
}

async function fetchSegmentWithRetry(
  provider: ethers.Provider,
  options: { address: string; topics: (string | null)[]; fromBlock: number; toBlock: number; },
  retries = 3
): Promise<ethers.Log[]> {
  const { address, topics, fromBlock, toBlock } = options;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await rpcLock.enqueue(`getLogs(${fromBlock}-${toBlock})`, async () => {
        return await provider.getLogs({ address, topics, fromBlock, toBlock });
      });
    } catch (error: any) {
      const isRateLimit = error.message?.includes('429') || error.message?.toLowerCase().includes('limit');
      if (attempt < retries - 1) {
        const waitTime = isRateLimit ? (15000 * (attempt + 1)) : (3000 * (attempt + 1));
        console.warn(`[EtherScout] Range ${fromBlock}-${toBlock} failed. Retrying in ${waitTime}ms...`);
        await delay(waitTime + Math.random() * 1000);
      } else {
        throw error;
      }
    }
  }
  return [];
}

async function getLogsSlotted(
  provider: ethers.Provider,
  options: {
    address: string;
    topics: (string | null)[];
    fromBlock: number;
    toBlock: number;
    walletFilter?: string;
  }
): Promise<ethers.Log[]> {
  const { fromBlock, toBlock, walletFilter } = options;
  if (fromBlock > toBlock) return [];

  const foundLogs: ethers.Log[] = [];
  const MAX_SEGMENT_SIZE = 10; // ALCHEMY LIMIT COMPLIANCE
  
  for (let s = toBlock; s >= fromBlock; s -= MAX_SEGMENT_SIZE) {
    const start = Math.max(fromBlock, s - MAX_SEGMENT_SIZE + 1);
    try {
      const logs = await fetchSegmentWithRetry(provider, { ...options, fromBlock: start, toBlock: s });
      
      if (walletFilter) {
        const filtered = logs.filter(log => {
          try {
            const parsed = transferInterface.parseLog(log as any);
            return parsed && (normalizeAddress(parsed.args[0]) === walletFilter || normalizeAddress(parsed.args[1]) === walletFilter);
          } catch { return false; }
        });
        foundLogs.push(...filtered);
      } else {
        foundLogs.push(...logs);
      }
    } catch (e: any) {
      console.warn(`[EtherScout] Skipping failed segment ${start}-${s}`);
    }
    await delay(120);
  }
  return foundLogs;
}

async function processLogs(logs: ethers.Log[], query: TransferQuery, provider: ethers.Provider, onProgress?: (p: SearchProgress) => void): Promise<TransferEvent[]> {
  if (logs.length === 0) return [];
  
  const normalizedToken = normalizeAddress(query.tokenAddress);
  const { decimals, symbol } = await getTokenMetadata(normalizedToken, provider);
  const blockNumbers = [...new Set(logs.map(log => log.blockNumber))];
  const blockTimestamps = new Map<number, number>();

  if (onProgress) onProgress({ blocksScanned: 0, maxBlocks: 0, foundCount: logs.length, status: `Syncing ${blockNumbers.length} timestamps...` });

  for (let i = 0; i < blockNumbers.length; i++) {
    const bn = blockNumbers[i];
    if (blockCache.has(bn)) {
      blockTimestamps.set(bn, blockCache.get(bn)!);
      continue;
    }
    
    try {
      const block = await rpcLock.enqueue<ethers.Block | null>(`getBlock(${bn})`, () => provider.getBlock(bn));
      if (block) {
        const ts = Number(block.timestamp);
        blockTimestamps.set(bn, ts);
        blockCache.set(bn, ts);
      }
      if (onProgress && i % 5 === 0) {
        onProgress({ blocksScanned: 0, maxBlocks: 0, foundCount: logs.length, status: `Syncing timestamps: ${i+1}/${blockNumbers.length}` });
      }
      await delay(50);
    } catch { }
  }

  return logs.map((log): TransferEvent | null => {
    try {
      const parsedLog = transferInterface.parseLog(log as any);
      if (!parsedLog) return null;
      const { from, to, value } = parsedLog.args;
      const valueRaw = value.toString();
      const num = parseFloat(ethers.formatUnits(valueRaw, decimals));
      
      return {
        chain: query.chain,
        tokenAddress: normalizedToken,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        timestamp: blockTimestamps.get(log.blockNumber) || Math.floor(Date.now() / 1000),
        from: normalizeAddress(from),
        to: normalizeAddress(to),
        valueRaw,
        valueFormatted: num < 0.0001 ? '< 0.0001' : num.toLocaleString(undefined, { maximumFractionDigits: 4 }),
        symbol,
        explorerUrl: `${CHAINS[query.chain].explorerBaseUrl}/tx/${log.transactionHash}`,
      };
    } catch { return null; }
  }).filter((e): e is TransferEvent => e !== null);
}

export const getRecentTransfers = async (
    query: TransferQuery, 
    apiUrls: ApiUrls, 
    onProgress?: (p: SearchProgress) => void
): Promise<TransferEvent[]> => {
  const tokenAddress = normalizeAddress(query.tokenAddress);
  const walletAddress = query.walletAddress?.trim() ? normalizeAddress(query.walletAddress) : undefined;
  const provider = createProvider(query.chain, apiUrls);
  const limit = query.limit || 25;
  
  const isBase = query.chain === 'base';
  const CHUNK_SIZE = isBase ? 100 : 200; 
  const MAX_BLOCKS_TO_SCAN = isBase ? 10000 : 15000; 
  
  let currentBlock = await provider.getBlockNumber();
  let blocksScanned = 0;
  const foundLogs: ethers.Log[] = [];

  console.info(`[EtherScout] Search initiated on ${query.chain} at block ${currentBlock}`);

  while (foundLogs.length < limit && blocksScanned < MAX_BLOCKS_TO_SCAN && currentBlock > 0) {
    const fromBlock = Math.max(0, currentBlock - CHUNK_SIZE + 1);
    
    if (onProgress) {
        onProgress({
            blocksScanned,
            maxBlocks: MAX_BLOCKS_TO_SCAN,
            foundCount: foundLogs.length,
            status: `Scanning blocks ${fromBlock} to ${currentBlock}...`
        });
    }

    console.group(`[EtherScout] Chunk: ${fromBlock} - ${currentBlock}`);
    const logs = await getLogsSlotted(provider, {
        address: tokenAddress, topics: [transferEventTopic], fromBlock, toBlock: currentBlock, walletFilter: walletAddress
    });
    console.groupEnd();

    foundLogs.push(...logs);
    currentBlock = fromBlock - 1;
    blocksScanned += CHUNK_SIZE;
    
    await delay(300); 
  }
  
  if (foundLogs.length === 0) return [];

  const uniqueLogsMap = new Map<string, ethers.Log>();
  for (const log of foundLogs) uniqueLogsMap.set(`${log.transactionHash}-${log.index}`, log);
  
  const sortedLogs = Array.from(uniqueLogsMap.values())
    .sort((a, b) => (b.blockNumber - a.blockNumber) || (b.transactionIndex - a.transactionIndex));
  
  return processLogs(sortedLogs.slice(0, limit), { ...query, tokenAddress, walletAddress }, provider, onProgress);
};
