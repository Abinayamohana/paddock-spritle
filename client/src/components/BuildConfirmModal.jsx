import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PlayCircle, X, HelpCircle, Cpu, Calendar, ShieldCheck, Zap } from 'lucide-react';

export default function BuildConfirmModal({ isOpen, onClose, onConfirm, project, loading }) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        
        {/* Backdrop overlay */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
        />

        {/* Modal container */}
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="relative bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden z-10 p-6 md:p-8 text-left"
        >
          {/* Close button */}
          <button 
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-full transition-colors"
          >
            <X size={18} />
          </button>

          {/* Icon + Title */}
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-50 border border-blue-100 p-2.5 rounded-2xl text-blue-600">
              <Zap size={22} className="stroke-[2.5] animate-pulse" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-800">Dispatch Xcode Cloud Run</h3>
              <p className="text-xs text-slate-400 font-medium">Trigger native iOS compilation in the cloud</p>
            </div>
          </div>

          <div className="space-y-4 text-xs font-semibold text-slate-500 mb-6">
            <p className="text-slate-400 font-medium leading-relaxed mb-4">
              You are about to launch a new iOS build run. Paddock will assemble your configurations, generate a secure API signature, and dispatch it to Apple's macOS fleet.
            </p>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4.5 space-y-2.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Target Workspace</span>
                <span className="text-slate-800 font-extrabold">{project?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Git branch reference</span>
                <span className="text-slate-800 font-mono font-bold">{project?.githubBranch}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Build Engine</span>
                <span className="text-blue-600 font-bold flex items-center gap-1">
                  <Cpu size={12} />
                  Apple Xcode Cloud
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cost per run</span>
                <span className="text-emerald-600 font-extrabold bg-emerald-50 px-2 py-0.5 border border-emerald-100 rounded">
                  FREE (25h Included)
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 text-[10px] text-slate-400 leading-normal font-medium mt-3 bg-blue-50/50 p-3.5 rounded-xl border border-blue-100/50">
              <ShieldCheck size={16} className="text-blue-500 shrink-0 mt-0.5" />
              <span>Xcode Cloud handles signing internally using secure certificates. Your .p8 developer keys are decrypted securely in memory only during API dispatch.</span>
            </div>
          </div>

          {/* Action triggers */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold py-3 rounded-xl text-xs transition-all active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3 rounded-xl text-xs transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Dispatching...
                </span>
              ) : (
                <>
                  <PlayCircle size={14} />
                  <span>Start Build</span>
                </>
              )}
            </button>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
}