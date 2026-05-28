import React from 'react';
import { Check, Loader2, Play } from 'lucide-react';

export default function BuildTimeline({ status, platform }) {
  const isAndroid = platform === 'android';
  
  const steps = [
    { name: 'Checkout Repository', desc: 'Pulling files from Git source control mapping' },
    { name: isAndroid ? 'Setup Java Engine' : 'Spin runner mac', desc: isAndroid ? 'Configuring Java SDK environments' : 'Spinning up Apple Mac Fleet virtual host' },
    { name: 'Install Dependencies', desc: 'Downloading workspace framework packages' },
    { name: isAndroid ? 'Gradle Native Compilation' : 'Xcode compiler archive', desc: isAndroid ? 'Triggering gradlew compile' : 'Building Swift and codesign signing archives' },
    { name: isAndroid ? 'Firebase OTA Distribution' : 'Apple TestFlight distribution', desc: isAndroid ? 'Uploading bundle to Firebase Distribution' : 'Pushing build package to TestFlight' }
  ];

  const getStepStatus = (index) => {
    if (status === 'success') return 'completed';
    if (status === 'failure' || status === 'cancelled') {
      // If failed, make all future steps queued, and mock active steps as error
      return 'queued';
    }

    if (status === 'queued') {
      return index === 0 ? 'active' : 'queued';
    }

    if (status === 'in_progress') {
      if (index === 0 || index === 1 || index === 2) return 'completed';
      if (index === 3) return 'active';
      return 'queued';
    }

    return 'queued';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-left space-y-4">
      <div>
        <h4 className="font-extrabold text-slate-800 text-sm">Compilation Pipeline Steps</h4>
        <p className="text-[10px] text-slate-400 font-semibold">Real-time status trackers for running compiler blocks.</p>
      </div>

      <div className="relative pl-6 border-l border-slate-100 space-y-6">
        {steps.map((step, idx) => {
          const stepStatus = getStepStatus(idx);
          
          return (
            <div key={idx} className="relative flex flex-col justify-start">
              
              {/* Dot badge */}
              <span className={`absolute -left-[30px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center border text-[9px] transition-all ${
                stepStatus === 'completed' 
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                  : stepStatus === 'active'
                    ? 'bg-blue-600 border-blue-600 text-white animate-pulse'
                    : 'bg-white border-slate-200 text-slate-400'
              }`}>
                {stepStatus === 'completed' ? (
                  <Check size={9} className="stroke-[3.5]" />
                ) : stepStatus === 'active' ? (
                  <Loader2 size={9} className="animate-spin stroke-[3.5]" />
                ) : (
                  idx + 1
                )}
              </span>

              <span className={`text-xs font-extrabold block ${
                stepStatus === 'active' ? 'text-blue-600' : 'text-slate-700'
              }`}>
                {step.name}
              </span>
              
              <span className="text-[10px] text-slate-400 font-medium block mt-0.5 leading-relaxed">
                {step.desc}
              </span>

            </div>
          );
        })}
      </div>
    </div>
  );
}
