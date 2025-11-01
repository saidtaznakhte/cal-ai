import React from 'react';
import { CameraIcon } from './Icons';

interface PermissionDeniedProps {
  onGoBack: () => void;
  featureName: string;
}

const PermissionDenied: React.FC<PermissionDeniedProps> = ({ onGoBack, featureName }) => {
  return (
    <div className="absolute inset-0 bg-white dark:bg-gray-900 z-40 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
      <div className="w-24 h-24 bg-red-100 dark:bg-red-900/50 rounded-full flex items-center justify-center mb-6">
        <CameraIcon className="w-12 h-12 text-red-500" />
      </div>
      <h2 className="text-2xl font-bold text-text-main dark:text-gray-100 mb-2">Camera Access Is Off</h2>
      <p className="text-text-light dark:text-gray-400 mb-8 max-w-sm">
        To use the {featureName} feature, you'll need to grant camera access in your browser's settings.
      </p>
      <button
        onClick={onGoBack}
        className="w-full max-w-xs bg-primary text-white font-bold py-3 px-6 rounded-xl text-lg transition-transform hover:scale-105"
      >
        Go Back
      </button>
       <p className="text-xs text-gray-400 mt-6 max-w-xs">
        Try looking for a camera icon in your address bar or find this site's permissions in your browser settings.
      </p>
    </div>
  );
};

export default PermissionDenied;
