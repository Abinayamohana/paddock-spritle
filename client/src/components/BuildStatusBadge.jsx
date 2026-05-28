import React from 'react';
import { CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

export default function BuildStatusBadge({ status }) {
  const getStyle = () => {
    switch (status?.toLowerCase()) {
      case 'success':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
          icon: <CheckCircle2 size={12} className="text-emerald-500 stroke-[2.5]" />,
          text: 'Success'
        };
      case 'failure':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-100',
          icon: <AlertTriangle size={12} className="text-rose-500 stroke-[2.5]" />,
          text: 'Failed'
        };
      case 'in_progress':
      case 'building':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-100 animate-pulse',
          icon: <span className="w-2.5 h-2.5 border border-blue-200 border-t-blue-600 rounded-full animate-spin shrink-0" />,
          text: 'Building'
        };
      case 'cancelled':
        return {
          bg: 'bg-slate-100 text-slate-600 border-slate-200',
          icon: <AlertTriangle size={12} className="text-slate-400" />,
          text: 'Cancelled'
        };
      default: // queued
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-100',
          icon: <Clock size={12} className="text-amber-500" />,
          text: 'Queued'
        };
    }
  };

  const current = getStyle();

  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2 py-0.5 rounded border uppercase tracking-wider ${current.bg}`}>
      {current.icon}
      <span>{current.text}</span>
    </span>
  );
}
