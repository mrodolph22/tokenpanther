
import React from 'react';

export const Footer: React.FC = () => {
    return (
        <footer className="bg-gray-900">
            <div className="container mx-auto px-4 py-6 text-center text-gray-500">
                <p>&copy; {new Date().getFullYear()} TokenPanther. All rights reserved.</p>
                <p className="text-sm mt-1">Data is for informational purposes only.</p>
            </div>
        </footer>
    );
};
