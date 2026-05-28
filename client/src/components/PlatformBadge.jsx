import React from 'react';

export default function PlatformBadge({ platform }) {
  const isAndroid = platform?.toLowerCase() === 'android';
  
  return (
    <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border ${
      isAndroid 
        ? 'bg-emerald-50 text-emerald-700 border-emerald-100/50' 
        : 'bg-blue-50 text-blue-600 border-blue-100/50'
    }`}>
      {isAndroid ? 'Android' : 'iOS'}
    </span>
  );
}
