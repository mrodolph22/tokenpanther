import React, { useState } from 'react';
import type { ChainId } from '../types';
import { CHAINS, POPULAR_TOKENS } from '../constants';

interface SearchFormProps {
  onSearch: (query: { chain: ChainId; tokenAddress: string; walletAddress: string; limit: number; }) => void;
  isLoading: boolean;
}

const ChainIcon: React.FC<{ chainId: ChainId }> = ({ chainId }) => {
    if (chainId === 'base') {
        return (
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="10" cy="10" r="10" fill="#0052FF" />
            </svg>
        )
    }
    return (
        <svg className="w-5 h-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 1.75l-6.25 10.5L12 17.5l6.25-5.25L12 1.75zM5.75 13l6.25 7.5 6.25-7.5L12 14.5 5.75 13z" />
        </svg>
    )
}

export const SearchForm: React.FC<SearchFormProps> = ({ onSearch, isLoading }) => {
  const [chain, setChain] = useState<ChainId>('eth');
  const [tokenSelection, setTokenSelection] = useState<string>(POPULAR_TOKENS.eth[0].address);
  const [tokenAddress, setTokenAddress] = useState<string>(POPULAR_TOKENS.eth[0].address);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [limit, setLimit] = useState<number>(25);
  
  const isCustomAddress = tokenSelection === 'custom';

  const handleChainChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newChain = e.target.value as ChainId;
    setChain(newChain);
    
    const firstTokenAddr = POPULAR_TOKENS[newChain][0].address;
    setTokenSelection(firstTokenAddr);
    setTokenAddress(firstTokenAddr);
    setWalletAddress('');
  };

  const handleTokenSelectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selection = e.target.value;
    setTokenSelection(selection);
    if (selection === 'custom') {
      setTokenAddress('');
    } else {
      setTokenAddress(selection);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenAddress.trim()) {
      alert("Token address is required.");
      return;
    }
    onSearch({ chain, tokenAddress: tokenAddress.trim(), walletAddress: walletAddress.trim(), limit });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-3">
          <label htmlFor="chain" className="block text-sm font-medium text-gray-300 mb-1">
            Blockchain Network
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <ChainIcon chainId={chain} />
            </div>
            <select
                id="chain"
                value={chain}
                onChange={handleChainChange}
                disabled={isLoading}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
            >
                {Object.values(CHAINS).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
          </div>
        </div>
        <div className="md:col-span-9">
          <label htmlFor="popularToken" className="block text-sm font-medium text-gray-300 mb-1">
            Token
          </label>
          <select
            id="popularToken"
            value={tokenSelection}
            onChange={handleTokenSelectionChange}
            disabled={isLoading}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
          >
            {POPULAR_TOKENS[chain].map((token) => (
              <option key={token.address} value={token.address}>{token.symbol}</option>
            ))}
            <option value="custom">Other (Enter Address)</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="tokenAddress" className="block text-sm font-medium text-gray-300 mb-1">
          Token Address {isCustomAddress && <span className="text-red-400">*</span>}
        </label>
        <input
          id="tokenAddress"
          type="text"
          value={tokenAddress}
          onChange={(e) => {
            if (isCustomAddress) setTokenAddress(e.target.value);
          }}
          placeholder={isCustomAddress ? 'Enter custom token address...' : ''}
          required={isCustomAddress}
          readOnly={!isCustomAddress}
          disabled={isLoading}
          className={`w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50 ${!isCustomAddress ? 'bg-gray-800 text-gray-400 cursor-default' : ''}`}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="walletAddress" className="block text-sm font-medium text-gray-300 mb-1">
            Wallet Address (Optional)
          </label>
          <input
            id="walletAddress"
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="Filter by a specific wallet..."
            disabled={isLoading}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
          />
        </div>
        <div>
            <label htmlFor="limit" className="block text-sm font-medium text-gray-300 mb-1">
                Show last
            </label>
            <select
                id="limit"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                disabled={isLoading}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
            >
                {[5, 10, 25, 50, 100, 250].map((value) => (
                    <option key={value} value={value}>{value} transfers</option>
                ))}
            </select>
        </div>
      </div>
      <div className="pt-2">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex justify-center items-center px-4 py-2.5 bg-blue-600 border border-transparent rounded-md font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Searching...
            </>
          ) : 'Search Transfers'}
        </button>
      </div>
    </form>
  );
};