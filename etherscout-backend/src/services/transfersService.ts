
import { ethers } from "ethers";
import { CHAINS } from "../chains";
import type { TransferQuery, TransferEvent, ApiUrls } from "../types";
import { createProvider } from "../rpcProvider";

class RpcQueue {
  private queue: Promise<any> = Promise.resolve();
  private count = 0;
  async enqueue<T>(label: string, task: () => Promise<T>): Promise<T> {
    const id = ++this.count;
    const result = this.queue.then(async () => {
      console.log(`[Backend RPC] [${id}] START: ${label}`);
      try {
        const r = await task();
        console.log(`[Backend RPC] [${id}] OK: ${label}`);
        return r;
      } catch (e) {
        console.error(`[Backend RPC] [${id}] FAIL: ${label}`, e);
        throw e;
      }
    });
    this.queue = result.catch(() => {});
    return result;
  }
}
const rpcLock = new RpcQueue();

const MAX_BLOCKS_TO_SCAN = 12_000; 

const ERC20_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
] as const;
const IFACE = new ethers.Interface(ERC20_ABI);
const TRANSFER_TOPIC = IFACE.getEvent("Transfer")!.topicHash;

const normalizeAddress = (address: string): string => {
  return ethers.getAddress(address.trim().toLowerCase());
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchLogsSegment(
  provider: ethers.Provider,
  params: { address: string; topics: (string | null)[]; fromBlock: number; toBlock: number; },
  retries = 3
): Promise<ethers.Log[]> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await rpcLock.enqueue(`eth_getLogs(${params.fromBlock}-${params.toBlock})`, async () => {
        return await provider.getLogs(params);
      });
    } catch (err: any) {
      const isRateLimit = err.message?.includes('429') || err.message?.toLowerCase().includes('limit');
      if (attempt < retries - 1) {
        const wait = isRateLimit ? (15000 * (attempt + 1)) : (3000 * (attempt + 1));
        await delay(wait);
      } else {
        return [];
      }
    }
  }
  return [];
}

async function getLogsSlotted(
  provider: ethers.Provider,
  params: { address: string; topics: (string | null)[]; fromBlock: number; toBlock: number; walletFilter?: string; }
): Promise<ethers.Log[]> {
  const { fromBlock, toBlock, walletFilter } = params;
  const results: ethers.Log[] = [];
  
  /**
   * CRITICAL: Alchemy Free Tier enforces a hard limit of 10 blocks per eth_getLogs request.
   */
  const MAX_SEGMENT_SIZE = 10;

  for (let s = toBlock; s >= fromBlock; s -= MAX_SEGMENT_SIZE) {
    const start = Math.max(fromBlock, s - MAX_SEGMENT_SIZE + 1);
    const logs = await fetchLogsSegment(provider, { ...params, fromBlock: start, toBlock: s });
    
    if (walletFilter) {
      const filtered = logs.filter(l => {
        try {
          const p = IFACE.parseLog(l);
          if (!p) return false;
          return normalizeAddress(p.args[0]) === walletFilter || normalizeAddress(p.args[1]) === walletFilter;
        } catch { return false; }
      });
      results.push(...filtered);
    } else {
      results.push(...logs);
    }
    await delay(150); 
  }
  return results;
}

export const getRecentTransfers = async (query: TransferQuery, apiUrls: ApiUrls): Promise<TransferEvent[]> => {
  const token = normalizeAddress(query.tokenAddress);
  const wallet = query.walletAddress?.trim() ? normalizeAddress(query.walletAddress) : undefined;

  const primary = createProvider(query.chain, apiUrls);
  const limit = query.limit || 25;
  const isBase = query.chain === 'base';
  const chunkSize = isBase ? 100 : 200;

  let cur = await primary.getBlockNumber();
  const stopAt = Math.max(0, cur - MAX_BLOCKS_TO_SCAN);
  const collected: ethers.Log[] = [];

  console.log(`[Backend] START Search | Token: ${token} | Chain: ${query.chain} | Limit: ${limit}`);

  while (collected.length < limit && cur > stopAt) {
    const fromBlock = Math.max(stopAt, cur - chunkSize + 1);
    console.log(`[Backend] Scanning Range: ${fromBlock} - ${cur} | Collected: ${collected.length}/${limit}`);

    const logs = await getLogsSlotted(primary, {
      address: token,
      topics: [TRANSFER_TOPIC],
      fromBlock,
      toBlock: cur,
      walletFilter: wallet
    });
    collected.push(...logs);

    cur = fromBlock - 1;
    await delay(400);
  }

  const uniq = new Map<string, ethers.Log>();
  for (const l of collected) uniq.set(`${l.transactionHash}:${l.index}`, l);
  let logs = Array.from(uniq.values());
  logs.sort((a, b) => (b.blockNumber - a.blockNumber) || (b.transactionIndex - a.transactionIndex));
  
  console.log(`[Backend] Search DONE. Found ${logs.length} unique logs. Processing metadata...`);
  return processLogs(logs.slice(0, limit), { ...query, tokenAddress: token, walletAddress: wallet }, primary);
};

async function processLogs(logs: ethers.Log[], query: TransferQuery, provider: ethers.Provider): Promise<TransferEvent[]> {
  if (!logs.length) return [];
  const chainCfg = CHAINS[query.chain];
  
  const { decimals, symbol } = await rpcLock.enqueue(`getTokenMeta(${query.tokenAddress})`, async () => {
    const c = new ethers.Contract(normalizeAddress(query.tokenAddress), ERC20_ABI, provider);
    const [d, s] = await Promise.all([
        c.decimals().then(Number).catch(() => 18),
        c.symbol().catch(() => 'TOKEN'),
    ]);
    return { decimals: d, symbol: s };
  });

  const results: TransferEvent[] = [];
  let processed = 0;
  for (const log of logs) {
    processed++;
    try {
      const p = IFACE.parseLog(log);
      if (!p) continue;
      
      const blk = await rpcLock.enqueue<ethers.Block | null>(`getBlock(${log.blockNumber})`, () => provider.getBlock(log.blockNumber));
      const val = p.args[2] as bigint;
      const human = Number(ethers.formatUnits(val, decimals));
      
      results.push({
        chain: query.chain,
        tokenAddress: query.tokenAddress,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        timestamp: blk ? Number(blk.timestamp) : Math.floor(Date.now()/1000),
        from: normalizeAddress(p.args[0]),
        to: normalizeAddress(p.args[1]),
        valueRaw: val.toString(),
        valueFormatted: human.toLocaleString(undefined, { maximumFractionDigits: 4 }),
        symbol,
        explorerUrl: `${chainCfg.explorerBaseUrl}/tx/${log.transactionHash}`,
      });

      if (processed % 10 === 0) console.log(`[Backend] Processed ${processed}/${logs.length} timestamps...`);
      await delay(50);
    } catch { }
  }
  console.log(`[Backend] Processing finished. Returning ${results.length} events.`);
  return results;
}
