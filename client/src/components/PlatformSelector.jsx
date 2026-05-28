import React from 'react';
import { Smartphone, Check } from 'lucide-react';

const AndroidIcon = ({ size = 24, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M17.5 10c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1zm-11 0c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1zm11.5 1.5c0-.8-.7-1.5-1.5-1.5H7.5c-.8 0-1.5.7-1.5 1.5v6c0 .8.7 1.5 1.5 1.5h1v3c0 .6.4 1 1 1s1-.4 1-1v-3h3v3c0 .6.4 1 1 1s1-.4 1-1v-3h1c.8 0 1.5-.7 1.5-1.5v-6zm-1.8-3.7l1.3-1.3c.4-.4.4-1 0-1.4s-1-.4-1.4 0l-1.5 1.5c-.8-.3-1.7-.5-2.6-.5s-1.8.2-2.6.5L9.3 5.1c-.4-.4-1-.4-1.4 0s-.4 1 0 1.4l1.3 1.3C7.6 8.7 6.7 10 6.2 11.5h11.6c-.5-1.5-1.4-2.8-2.6-3.7z" />
  </svg>
);

const IosIcon = ({ size = 24, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.7-1.13 1.84-1 2.94.9.07 2.01-.52 2.83-1.33z" />
  </svg>
);

export default function PlatformSelector({ selectedPlatform, onSelect }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-bold text-slate-800">Target Compilation Platform</h3>
        <p className="text-xs text-slate-400 font-medium">Select the target mobile runtime to establish the correct build runner engine.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* iOS Selection Card */}
        <button
          type="button"
          onClick={() => onSelect('ios')}
          className={`relative border-2 rounded-3xl p-6 text-left transition-all flex flex-col justify-between h-48 hover:shadow-md active:scale-[0.99] ${
            selectedPlatform === 'ios'
              ? 'border-blue-500 bg-blue-50/10 shadow-sm'
              : 'border-slate-200 bg-white hover:border-slate-350'
          }`}
        >
          {selectedPlatform === 'ios' && (
            <span className="absolute top-4 right-4 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center">
              <Check size={12} className="stroke-[3]" />
            </span>
          )}
          
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
            selectedPlatform === 'ios' ? 'bg-blue-100 text-blue-600' : 'bg-slate-50 text-slate-400'
          }`}>
            <IosIcon size={24} />
          </div>

          <div className="space-y-1">
            <span className="font-extrabold text-slate-800 text-lg block">iOS Build Pipeline</span>
            <span className="text-xs text-slate-400 font-medium block leading-relaxed">
              Compile and deploy directly using **Apple Xcode Cloud** runners and distribute releases through **TestFlight**.
            </span>
          </div>
        </button>

        {/* Android Selection Card */}
        <button
          type="button"
          onClick={() => onSelect('android')}
          className={`relative border-2 rounded-3xl p-6 text-left transition-all flex flex-col justify-between h-48 hover:shadow-md active:scale-[0.99] ${
            selectedPlatform === 'android'
              ? 'border-emerald-500 bg-emerald-50/10 shadow-sm'
              : 'border-slate-200 bg-white hover:border-slate-350'
          }`}
        >
          {selectedPlatform === 'android' && (
            <span className="absolute top-4 right-4 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center">
              <Check size={12} className="stroke-[3]" />
            </span>
          )}

          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
            selectedPlatform === 'android' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-400'
          }`}>
            <AndroidIcon size={24} />
          </div>

          <div className="space-y-1">
            <span className="font-extrabold text-slate-800 text-lg block">Android Build Pipeline</span>
            <span className="text-xs text-slate-400 font-medium block leading-relaxed">
              Compile natively inside **GitHub Actions** (`ubuntu-latest`) and distribute releases via **Firebase App Distribution**.
            </span>
          </div>
        </button>

      </div>
    </div>
  );
}
