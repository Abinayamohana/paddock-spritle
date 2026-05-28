import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Clock, GitBranch, ArrowRight, Download, ExternalLink } from 'lucide-react';

export default function BuildCard({ build, branch }) {
  const getStatusStyle = (status) => {
    switch (status) {
      case 'success':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
          icon: <CheckCircle2 size={16} className="text-emerald-500 stroke-[2.5]" />,
          text: 'Success'
        };
      case 'failure':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-100',
          icon: <AlertTriangle size={16} className="text-rose-500 stroke-[2.5]" />,
          text: 'Failed'
        };
      case 'in_progress':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-100 animate-pulse',
          icon: <div className="w-3.5 h-3.5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />,
          text: 'Building'
        };
      case 'cancelled':
        return {
          bg: 'bg-slate-100 text-slate-600 border-slate-200',
          icon: <AlertTriangle size={16} className="text-slate-400" />,
          text: 'Cancelled'
        };
      default: // queued
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-100',
          icon: <Clock size={16} className="text-amber-500" />,
          text: 'Queued'
        };
    }
  };

  const status = getStatusStyle(build.status);
  const timeFormatted = new Date(build.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left">
      
      {/* Build identity */}
      <div className="flex items-center gap-4">
        <div className={`p-2.5 rounded-xl border flex items-center justify-center ${status.bg}`}>
          {status.icon}
        </div>
        
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-800 text-lg">Build #{build.buildNumber}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${status.bg}`}>
              {status.text}
            </span>
          </div>
          
          <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400 font-semibold font-mono">
            <span className="flex items-center gap-1">
              <GitBranch size={12} />
              {branch || build.projectId?.githubBranch || 'main'}
            </span>
            <span>{timeFormatted}</span>
          </div>
        </div>
      </div>

      {/* Action triggers */}
      <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
        {build.status === 'success' && build.testflightLink && (
          <a
            href={build.testflightLink}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-amber-50 border border-amber-200/80 rounded-xl text-amber-700 hover:bg-amber-100/80 transition-colors"
            title="Install via TestFlight"
          >
            <ExternalLink size={14} className="stroke-[2.5]" />
          </a>
        )}

        {build.status === 'success' && build.artifactUrl && (
          <a
            href={build.artifactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-200 transition-colors"
            title="Download compiled IPA"
          >
            <Download size={14} className="stroke-[2.5]" />
          </a>
        )}

        <Link
          to={`/builds/${build._id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-150 px-3.5 py-2.5 rounded-xl transition-all"
        >
          <span>Logs Cockpit</span>
          <ArrowRight size={12} className="stroke-[2.5]" />
        </Link>
      </div>

    </div>
  );
}