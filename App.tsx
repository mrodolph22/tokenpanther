
import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { SearchForm } from './components/SearchForm';
import { TransfersTable } from './components/TransfersTable';
import type { TransferEvent, TransferQuery, ChainId, ApiUrls, SearchProgress } from './types';
import { getRecentTransfers } from './services/transferService';
import { Footer } from './components/Footer';
import { ApiConfigurationPrompt } from './components/ApiConfigurationPrompt';

const App: React.FC = () => {
  const [transfers, setTransfers] = useState<TransferEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [apiUrls, setApiUrls] = useState<ApiUrls | null>(null);
  const [searchProgress, setSearchProgress] = useState<SearchProgress | null>(null);

  const handleSearch = useCallback(async (searchQuery: { chain: ChainId; tokenAddress: string; walletAddress: string; limit: number; }) => {
    if (!apiUrls) {
      setError("API URLs are not configured.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    setTransfers([]);
    setSearchProgress({ blocksScanned: 0, maxBlocks: 10000, foundCount: 0, status: 'Initializing search...' });

    const query: TransferQuery = {
      ...searchQuery,
    };

    try {
      const results = await getRecentTransfers(query, apiUrls, (p) => {
          setSearchProgress(p);
      });
      setTransfers(results);
    } catch (err) {
       setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
      setSearchProgress(null);
    }
  }, [apiUrls]);
  
  const handleConfigure = (urls: ApiUrls) => {
    setApiUrls(urls);
    setTransfers([]);
    setHasSearched(false);
    setError(null);
  };

  const handleResetConfig = () => {
    setApiUrls(null);
  };

  if (!apiUrls) {
    return <ApiConfigurationPrompt onConfigure={handleConfigure} />;
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col">
      <Header onResetConfig={handleResetConfig} />
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-2xl p-6 md:p-8 border border-gray-700">
            <h2 className="text-2xl font-bold text-white mb-2">ERC-20 Transfer Explorer</h2>
            <p className="text-gray-400 mb-6">
              Enter a token address to see its recent transfers on Ethereum or Base.
            </p>
            <SearchForm onSearch={handleSearch} isLoading={isLoading} />
          </div>

          <div className="mt-10">
            <TransfersTable
              transfers={transfers}
              isLoading={isLoading}
              error={error}
              hasSearched={hasSearched}
              progress={searchProgress}
            />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;
