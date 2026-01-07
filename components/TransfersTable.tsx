
import React from 'react';
import type { TransferEvent, SearchProgress } from '../types';

interface TransfersTableProps {
  transfers: TransferEvent[];
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
  progress?: SearchProgress | null;
}

const SkeletonRow: React.FC = () => (
  <tr className="bg-gray-800 border-b border-gray-700 animate-pulse">
    <td className="px-6 py-4"><div className="h-4 bg-gray-700 rounded w-24"></div></td>
    <td className="px-6 py-4 hidden md:table-cell"><div className="h-4 bg-gray-700 rounded w-32"></div></td>
    <td className="px-6 py-4"><div className="h-4 bg-gray-700 rounded w-32"></div></td>
    <td className="px-6 py-4"><div className="h-4 bg-gray-700 rounded w-32"></div></td>
    <td className="px-6 py-4"><div className="h-4 bg-gray-700 rounded w-16"></div></td>
  </tr>
);

const EmptyState: React.FC<{ hasSearched: boolean; }> = ({ hasSearched }) => (
    <div className="text-center py-16 px-6 bg-gray-800 rounded-lg border border-gray-700">
        <svg className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <h3 className="mt-2 text-lg font-medium text-white">
            {hasSearched ? 'No Transfers Found' : 'Find ERC-20 Transfers'}
        </h3>
        <p className="mt-1 text-sm text-gray-400">
            {hasSearched ? 'There were no recent transfers for the specified criteria.' : 'Use the form above to search for token transfers.'}
        </p>
    </div>
);


export const TransfersTable: React.FC<TransfersTableProps> = ({ transfers, isLoading, error, hasSearched, progress }) => {
  const formatAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`;
  const formatTimestamp = (timestamp: number) => {
    const now = new Date();
    const txDate = new Date(timestamp * 1000);
    const diffSeconds = Math.round((now.getTime() - txDate.getTime()) / 1000);

    if (diffSeconds < 60) return `${diffSeconds}s ago`;
    const diffMinutes = Math.round(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.round(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return txDate.toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {progress && (
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 animate-pulse">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-blue-300">Blockchain Scan in Progress...</span>
                    <span className="text-xs font-mono text-blue-400">
                        {progress.blocksScanned > 0 ? `${progress.blocksScanned.toLocaleString()} / ${progress.maxBlocks.toLocaleString()} blocks` : ''}
                    </span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-1.5 mb-2">
                    <div 
                        className="bg-blue-500 h-1.5 rounded-full transition-all duration-500" 
                        style={{ width: `${Math.min(100, (progress.blocksScanned / progress.maxBlocks) * 100)}%` }}
                    ></div>
                </div>
                <div className="flex justify-between items-center">
                    <p className="text-xs text-blue-200/70 italic">{progress.status}</p>
                    <p className="text-xs font-bold text-green-400">Found: {progress.foundCount}</p>
                </div>
            </div>
        )}
        <div className="relative overflow-x-auto shadow-md rounded-lg border border-gray-700">
            <table className="w-full text-sm text-left text-gray-400">
            <thead className="text-xs uppercase bg-gray-700 text-gray-400">
                <tr>
                <th scope="col" className="px-6 py-3">Tx Hash</th>
                <th scope="col" className="px-6 py-3 hidden md:table-cell">Time</th>
                <th scope="col" className="px-6 py-3">From</th>
                <th scope="col" className="px-6 py-3">To</th>
                <th scope="col" className="px-6 py-3">Value</th>
                </tr>
            </thead>
            <tbody>
                {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
            </tbody>
            </table>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10 px-4 bg-red-900/20 border border-red-500 rounded-lg">
        <h3 className="text-lg font-semibold text-red-300">An Error Occurred</h3>
        <p className="text-red-400 mt-2">{error}</p>
      </div>
    );
  }

  if (transfers.length === 0) {
    return <EmptyState hasSearched={hasSearched} />;
  }
  
  return (
    <div className="relative overflow-x-auto shadow-md sm:rounded-lg border border-gray-700">
      <table className="w-full text-sm text-left rtl:text-right text-gray-400">
        <thead className="text-xs uppercase bg-gray-700 text-gray-400">
          <tr>
            <th scope="col" className="px-6 py-3">Tx Hash</th>
            <th scope="col" className="px-6 py-3 hidden md:table-cell">Time</th>
            <th scope="col" className="px-6 py-3">From</th>
            <th scope="col" className="px-6 py-3">To</th>
            <th scope="col" className="px-6 py-3 text-right">Value</th>
          </tr>
        </thead>
        <tbody>
          {transfers.map((tx) => (
            <tr key={tx.txHash} className="bg-gray-800 border-b border-gray-700 hover:bg-gray-700/50 transition-colors">
              <td className="px-6 py-4 font-mono">
                <a href={tx.explorerUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                  {formatAddress(tx.txHash)}
                </a>
              </td>
              <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                {formatTimestamp(tx.timestamp)}
              </td>
              <td className="px-6 py-4 font-mono text-purple-300">{formatAddress(tx.from)}</td>
              <td className="px-6 py-4 font-mono text-green-300">{formatAddress(tx.to)}</td>
              <td className="px-6 py-4 text-right font-semibold text-white">
                {tx.valueFormatted} <span className="text-gray-400 font-normal">{tx.symbol}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
