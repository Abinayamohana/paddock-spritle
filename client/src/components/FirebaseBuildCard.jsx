import React from 'react';
import { Smartphone, ExternalLink, Users, FileText } from 'lucide-react';

export default function FirebaseBuildCard({ build, testerGroups, releaseNotes }) {
  if (!build || build.platform !== 'android') return null;

  return (
    <div className="border-2 border-emerald-250 bg-gradient-to-r from-emerald-50/40 to-emerald-50/80 rounded-3xl p-6 shadow-sm text-left flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      
      <div className="space-y-2.5 max-w-xl">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[9px] font-extrabold text-emerald-700 uppercase tracking-widest bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200">
            🔥 Firebase App Distribution
          </span>
          <span className="text-[10px] font-bold text-slate-400">OTA Release Successful</span>
        </div>

        <h3 className="font-extrabold text-lg text-slate-800">Android Build Available for Testers</h3>
        
        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          The compilation successfully finished on the runner. Sign signatures were generated, the APK was compiled, and it has been published to Firebase.
        </p>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 pt-1">
          {testerGroups && (
            <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              <Users size={12} className="text-slate-400" />
              <span>Groups: <strong className="text-slate-700">{testerGroups}</strong></span>
            </div>
          )}
          {releaseNotes && (
            <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              <FileText size={12} className="text-slate-400" />
              <span className="truncate max-w-[200px]">Notes: <strong className="text-slate-700">"{releaseNotes}"</strong></span>
            </div>
          )}
        </div>
      </div>

      {build.firebaseLink && (
        <a
          href={build.firebaseLink}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/10 active:scale-[0.98] transition-all w-full md:w-auto shrink-0"
        >
          <span>Install APK Release</span>
          <ExternalLink size={14} />
        </a>
      )}

    </div>
  );
}
