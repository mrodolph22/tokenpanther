import { ethers } from 'ethers';
import type { ChainId, ApiUrls } from './types';

export const createProvider = (chain: ChainId, apiUrls: ApiUrls): ethers.Provider => {
  let primaryUrl: string | undefined;
  // Fallback could be implemented here using apiUrls.ankr...
  
  if (chain === 'eth') {
    primaryUrl = apiUrls.ethHttpUrl;
  } else if (chain === 'base') {
    primaryUrl = apiUrls.baseHttpUrl;
  }

  if (!primaryUrl) {
    throw new Error(`RPC URL for chain ${chain} is missing in the request.`);
  }
  
  // Note: FallbackProvider could be integrated here if needed, using the optional Ankr URLs.
  // Ethers v6 automatically batches JSON-RPC requests, which is efficient for fetching block timestamps.
  // We rely on the default batching settings for stability, as overly large batches can cause RPC timeouts.
  return new ethers.JsonRpcProvider(primaryUrl);
};
