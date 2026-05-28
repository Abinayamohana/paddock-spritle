import React, { useRef, useEffect } from 'react';
import { Terminal } from 'lucide-react';

export default function LogViewer({ logs, platform, isTerminal }) {
  const terminalEndRef = useRef(null);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const prefix = platform === 'android' ? '[GitHub Actions]' : '[Xcode Cloud]';

  return (
    <div className="bg-[#0f172a] border border-slate-900 rounded-[32px] overflow-hidden flex flex-col min-h-[500px] shadow-lg">
      
      {/* Terminal Tab Header */}
      <div className="bg-slate-900 px-6 py-3.5 flex items-center justify-between border-b border-slate-950">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-blue-500" />
          <span className="font-mono text-xs font-bold text-slate-400">
            {platform === 'android' ? 'github_actions_terminal.log' : 'xcodecloud_terminal.log'}
          </span>
        </div>
        
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
        </div>
      </div>

      {/* Scrollable Logs box */}
      <div className="flex-1 p-6 font-mono text-xs text-slate-300 overflow-y-auto max-h-[460px] text-left space-y-2 select-all selection:bg-blue-600 selection:text-white">
        {logs.length === 0 ? (
          <div className="text-slate-500 italic py-20 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-5 h-5 border-2 border-slate-600 border-t-blue-500 rounded-full animate-spin" />
            <span>⏳ Awaiting build compilation logs...</span>
          </div>
        ) : (
          logs.map((line, idx) => {
            let colorClass = "text-slate-300";
            
            // Syntax coloring
            if (line.includes("[spm]") || line.includes("[export]")) colorClass = "text-indigo-300";
            if (line.includes("[firebase]") || line.includes("[signing]")) colorClass = "text-amber-300";
            if (line.includes("[gradle]") || line.includes("[npm]")) colorClass = "text-sky-300";
            if (line.includes("Succeeded") || line.includes("success") || line.includes("complete") || line.includes("SUCCEEDED")) colorClass = "text-emerald-400";
            if (line.includes("Failed") || line.includes("error")) colorClass = "text-rose-400 font-bold";
            if (line.includes("🔑") || line.includes("⚙️") || line.includes("🚀") || line.includes("🍎") || line.includes("☁️") || line.includes("🤖")) colorClass = "text-blue-400 font-bold";

            return (
              <p key={idx} className={`${colorClass} leading-relaxed break-all`}>
                {line.startsWith('[') ? line : `${prefix} ${line}`}
              </p>
            );
          })
        )}
        <div ref={terminalEndRef} />
      </div>

    </div>
  );
}
