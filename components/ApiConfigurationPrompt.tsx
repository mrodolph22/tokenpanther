import React, { useState } from 'react';
import type { ApiUrls } from '../types';

interface ApiConfigurationPromptProps {
  onConfigure: (urls: ApiUrls) => void;
}

export const ApiConfigurationPrompt: React.FC<ApiConfigurationPromptProps> = ({ onConfigure }) => {
  const [ethUrl, setEthUrl] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [formError, setFormError] = useState('');
  
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    type: 'success' | 'error';
    message: string;
    curl: string;
  } | null>(null);

  const maskApiKey = (url: string): string => {
      try {
        const urlObj = new URL(url);
        const pathParts = urlObj.pathname.split('/');
        if (pathParts.length > 2) {
            pathParts[pathParts.length - 1] = 'YOUR_API_KEY';
            urlObj.pathname = pathParts.join('/');
            return urlObj.toString();
        }
        return url;
      } catch {
        return url;
      }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setTestResult(null);

    if (!ethUrl.trim() || !baseUrl.trim()) {
      setFormError('Both Ethereum and Base URLs are required.');
      return;
    }
    
    try {
        new URL(ethUrl);
        new URL(baseUrl);
    } catch(err) {
        setFormError('Please enter valid HTTP URLs.');
        return;
    }

    setIsTesting(true);

    const requestBody = JSON.stringify({
        id: 1,
        jsonrpc: '2.0',
        method: 'eth_blockNumber',
    });
    
    const curlCommand = `curl ${maskApiKey(ethUrl)} \\
  --request POST \\
  --header 'accept: application/json' \\
  --header 'content-type: application/json' \\
  --data '${requestBody}'`;

    try {
        const response = await fetch(ethUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: requestBody
        });

        if (!response.ok) {
            throw new Error(`Request failed with status: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        if (data.error) {
            throw new Error(`RPC Error: ${data.error.message}`);
        }

        const blockNumber = parseInt(data.result, 16);
        setTestResult({
            type: 'success',
            message: `Connection successful! Latest block: ${blockNumber.toLocaleString()}`,
            curl: curlCommand,
        });

        setTimeout(() => {
            onConfigure({
              ethHttpUrl: ethUrl.trim(),
              baseHttpUrl: baseUrl.trim(),
            });
        }, 2000);

    } catch (err: any) {
        setTestResult({
            type: 'error',
            message: `Connection Failed: ${err.message}. Please check your URL and API key.`,
            curl: curlCommand,
        });
        setIsTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-2xl p-6 md:p-8 border border-gray-700">
          <div className="text-center mb-6">
             <h2 className="text-2xl font-bold text-white">Configure API Access</h2>
             <p className="text-gray-400 mt-2">
                Enter your Alchemy RPC URLs to connect to the blockchain.
             </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="ethUrl" className="block text-sm font-medium text-gray-300 mb-1">
                🔑 Alchemy Ethereum Mainnet HTTP URL
              </label>
              <input
                id="ethUrl"
                type="text"
                value={ethUrl}
                onChange={(e) => setEthUrl(e.target.value)}
                placeholder="https://eth-mainnet.g.alchemy.com/v2/..."
                required
                disabled={isTesting}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
              />
            </div>
             <div>
              <label htmlFor="baseUrl" className="block text-sm font-medium text-gray-300 mb-1">
                🔑 Alchemy Base Mainnet HTTP URL
              </label>
              <input
                id="baseUrl"
                type="text"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://base-mainnet.g.alchemy.com/v2/..."
                required
                disabled={isTesting}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition disabled:opacity-50"
              />
            </div>

            {formError && (
              <div className="text-center text-sm text-red-400">
                {formError}
              </div>
            )}

            <div className="pt-2">
                <button
                type="submit"
                disabled={isTesting}
                className="w-full flex justify-center items-center px-4 py-2.5 bg-blue-600 border border-transparent rounded-md font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 transition disabled:opacity-50 disabled:cursor-wait"
                >
                  {isTesting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Testing Connection...
                    </>
                  ) : 'Connect & Start Exploring'}
                </button>
            </div>
            <p className="text-xs text-gray-500 text-center pt-2">
                Your keys are only used for this session and are not stored.
            </p>
          </form>

          {testResult && (
            <div className="mt-6 space-y-3">
              <div>
                  <label className="text-sm font-medium text-gray-300">Connection Test Request:</label>
                  <pre className="mt-1 p-3 bg-gray-900 rounded-md text-xs text-gray-300 overflow-x-auto">
                      <code>{testResult.curl}</code>
                  </pre>
              </div>
              <div
                className={`p-3 rounded-md text-sm ${
                  testResult.type === 'success'
                    ? 'bg-green-900/30 text-green-300'
                    : 'bg-red-900/30 text-red-300'
                }`}
              >
                <span className="font-bold">{testResult.type === 'success' ? 'Success: ' : 'Error: '}</span>
                {testResult.message}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};