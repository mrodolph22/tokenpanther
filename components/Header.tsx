import React from 'react';

const EtherIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-8 h-8"
    {...props}
  >
    <path d="M12 1.75l-6.25 10.5L12 17.5l6.25-5.25L12 1.75zM5.75 13l6.25 7.5 6.25-7.5L12 14.5 5.75 13z" />
  </svg>
);

interface HeaderProps {
    onResetConfig: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onResetConfig }) => {
  return (
    <header className="bg-gray-800/30 backdrop-blur-lg border-b border-gray-700 sticky top-0 z-10">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
             <EtherIcon className="text-blue-400" />
            <h1 className="text-xl font-bold text-white tracking-tight">
              TokenPanther
            </h1>
          </div>
          <button
            onClick={onResetConfig}
            className="flex items-center space-x-2 px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700 border border-gray-600 rounded-md text-sm font-medium text-gray-300 transition"
            aria-label="Change API settings"
           >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.532 1.532 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.532 1.532 0 01-.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106A1.532 1.532 0 0111.49 3.17zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
             <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
