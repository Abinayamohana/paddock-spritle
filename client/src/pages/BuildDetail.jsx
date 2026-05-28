import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { buildAPI } from '../services/api';
import { motion } from 'framer-motion';
import { ArrowLeft, GitBranch, Calendar, Terminal, AlertTriangle, Clock, CheckCircle2, Download, ExternalLink, Cpu, RefreshCw } from 'lucide-react';

export default function BuildDetail() {
  const { id } = useParams();
  const [build, setBuild] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);

  // Use a ref to track current status without stale closure issues
  const statusRef = useRef(null);
  const terminalEndRef = useRef(null);

  // Fetch build meta parameters
  const fetchBuildDetail = async () => {
    try {
      const data = await buildAPI.getOne(id);
      setBuild(data);
      statusRef.current = data?.status; // keep ref in sync
    } catch (err) {
      console.error('Failed to load build details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildDetail();

    // Poll every 4 seconds. The interval always runs; we stop once status is terminal.
    const TERMINAL = ['success', 'failure', 'cancelled'];
    const interval = setInterval(() => {
      if (!TERMINAL.includes(statusRef.current)) {
        fetchBuildDetail();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [id]); // only re-run when build id changes

  // Manual sync from App Store Connect API
  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const result = await buildAPI.syncStatus(id);
      setSyncMessage({ type: 'success', text: `Synced ✓ — Xcode Cloud: ${result.xcodeCloud.progress}${result.xcodeCloud.completion ? ' / ' + result.xcodeCloud.completion : ''} → ${result.paddockStatus.toUpperCase()}` });
      await fetchBuildDetail();
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Unknown error. Check server terminal for details.';
      setSyncMessage({ type: 'error', text: msg });
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMessage(null), 8000);
    }
  };
  // Connect to SSE EventSource stream
  useEffect(() => {
    if (!id) return;
    
    setLogs([]);
    const sseUrl = buildAPI.getLogsSseUrl(id);
    const eventSource = new EventSource(sseUrl);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data && data.text) {
          setLogs(prev => [...prev, data.text]);
        }
      } catch (err) {
        console.error('Failed parsing SSE packet:', err);
      }
    };

    eventSource.addEventListener('close', () => {
      console.log('SSE Stream closed.');
      eventSource.close();
      fetchBuildDetail();
    });

    eventSource.onerror = (err) => {
      console.warn('EventSource encountered close or error, wrapping up:', err);
      eventSource.close();
      fetchBuildDetail();
    };

    return () => {
      eventSource.close();
    };
  }, [id]);

  // Scroll terminal logs on update
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 mt-16">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
          <span className="text-sm text-slate-400 font-bold uppercase tracking-wider">Retrieving build details...</span>
        </div>
      </div>
    );
  }

  if (!build) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center space-y-3 p-6 text-center mt-16">
          <AlertTriangle size={32} className="text-rose-500" />
          <h3 className="font-extrabold text-slate-800 text-lg">Build Cockpit Unreachable</h3>
          <p className="text-slate-400 text-xs max-w-xs leading-relaxed font-medium">We couldn't locate this build record on our databases.</p>
          <Link to="/dashboard" className="text-xs bg-slate-900 text-white font-bold px-5 py-3 rounded-xl shadow-sm">Return to safety</Link>
        </div>
      </div>
    );
  }

  const timeFormatted = new Date(build.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6 flex flex-col justify-start mt-16">
        
        {/* Navigation & Header info */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
          <div>
            <Link 
              to={`/projects/${build.projectId?._id || ''}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider mb-2"
            >
              <ArrowLeft size={14} />
              <span>Project Builds</span>
            </Link>
            
            <div className="flex items-center gap-3.5">
              <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">
                Build Generation Cockpit
              </h2>
              <span className="font-mono text-xl font-black text-slate-400">
                #{build.buildNumber}
              </span>
            </div>
            
            <p className="text-xs text-slate-400 font-bold font-mono mt-1">
              {build.projectId?.githubRepo}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Sync status from Xcode Cloud button — always visible for in-progress builds */}
            {(build.status === 'queued' || build.status === 'in_progress') && (
              <button
                onClick={handleSync}
                disabled={syncing}
                className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-xs font-bold px-4 py-3 rounded-2xl flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60"
              >
                <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
                <span>{syncing ? 'Syncing...' : 'Sync from Xcode Cloud'}</span>
              </button>
            )}

            {build.status === 'success' && build.testflightLink && (
              <a 
                href={build.testflightLink}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 text-xs font-extrabold px-4 py-3 rounded-2xl flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
              >
                <ExternalLink size={14} />
                <span>TestFlight public link</span>
              </a>
            )}

            {build.status === 'success' && build.artifactUrl && (
              <a 
                href={build.artifactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-3 rounded-2xl flex items-center gap-1.5 shadow-md shadow-slate-950/10 transition-all active:scale-95"
              >
                <Download size={14} />
                <span>Download IPA</span>
              </a>
            )}
          </div>
        </div>

        {/* Sync result message banner */}
        {syncMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-xs font-semibold px-4 py-3 rounded-2xl border flex items-center gap-2 ${
              syncMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-600'
            }`}
          >
            <RefreshCw size={12} />
            {syncMessage.text}
          </motion.div>
        )}

        {/* Dynamic TestFlight Invitation Banner */}
        {build.status === 'success' && build.testflightLink && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-2 border-amber-200/80 bg-gradient-to-r from-amber-50/50 to-amber-50 rounded-3xl p-6 shadow-sm text-left flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="space-y-1 max-w-xl">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-600 uppercase tracking-widest bg-amber-100 px-2 py-0.5 rounded border border-amber-250">
                🚀 Build Available on Apple Store
              </span>
              <h3 className="font-extrabold text-lg text-slate-800">TestFlight Beta Testing invite</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                The compilation was completed, signed successfully using the AES key vault, and uploaded to TestFlight. Internal and external beta testers can evaluate this build using the public link.
              </p>
            </div>
            
            <a 
              href={build.testflightLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-extrabold px-6 py-3.5 rounded-2xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all w-full md:w-auto justify-center"
            >
              <span>Install via TestFlight</span>
              <ExternalLink size={14} />
            </a>
          </motion.div>
        )}

        {/* Dashboard grid panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Timeline and metadata detail side */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-left space-y-6">
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm">Runner parameters</h3>
              <p className="text-slate-400 text-xs font-medium">Run context parameters for the target macOS machine.</p>
            </div>

            <div className="space-y-4 text-xs font-semibold text-slate-500">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Trigger Status</span>
                <span className={`uppercase text-[10px] font-bold px-2.5 py-0.5 rounded border ${
                  build.status === 'success' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                    : build.status === 'failure'
                      ? 'bg-rose-50 text-rose-600 border-rose-100'
                      : 'bg-blue-50 text-blue-700 border border-blue-100 animate-pulse'
                }`}>
                  {build.status === 'in_progress' ? 'Building' : build.status}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Action Branch</span>
                <span className="font-mono text-slate-700 flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 border border-slate-100 rounded-md">
                  <GitBranch size={12} className="text-slate-400" />
                  {build.projectId?.githubBranch || build.branch || '—'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Started on</span>
                <span className="text-slate-700 flex items-center gap-1 font-mono">
                  {timeFormatted}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-400">Xcode Cloud Run ID</span>
                <span className="font-mono text-slate-700 truncate max-w-[120px]">{build.xcodeCloudBuildId || 'simulated_run'}</span>
              </div>
            </div>

            {/* Simulated compiler visual metrics progress circle */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4.5 text-center flex flex-col items-center justify-center space-y-2">
              <Clock size={20} className="text-blue-500 animate-spin" style={{ animationDuration: build.status === 'in_progress' || build.status === 'queued' ? '3s' : '0s' }} />
              <div className="text-xs font-extrabold text-slate-700">Xcode Cloud Build Duration</div>
              <div className="text-[10px] text-slate-400 font-medium leading-relaxed">Estimated: 5 - 10 minutes (Apple Mac Fleet)</div>
            </div>

          </div>

          {/* Live Terminal Console logs container */}
          <div className="lg:col-span-2 bg-[#0f172a] border border-slate-900 rounded-[32px] overflow-hidden flex flex-col min-h-[500px] shadow-lg">
            
            {/* Terminal Tab Header */}
            <div className="bg-slate-900 px-6 py-3.5 flex items-center justify-between border-b border-slate-950">
              <div className="flex items-center gap-2">
                <Terminal size={15} className="text-blue-500" />
                <span className="font-mono text-xs font-bold text-slate-400">
                  xcodecloud_terminal.log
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
                  <span>⏳ Awaiting Apple Xcode Cloud signals...</span>
                </div>
              ) : (
                logs.map((line, idx) => {
                  let colorClass = "text-slate-300";
                  if (line.includes("[spm]") || line.includes("[export]")) colorClass = "text-indigo-300";
                  if (line.includes("Succeeded") || line.includes("success") || line.includes("complete")) colorClass = "text-emerald-400";
                  if (line.includes("Failed") || line.includes("error")) colorClass = "text-rose-400 font-bold";
                  if (line.includes("🔑") || line.includes("⚙️") || line.includes("🚀") || line.includes("🍎") || line.includes("☁️")) colorClass = "text-blue-400 font-bold";

                  return (
                    <p key={idx} className={`${colorClass} leading-relaxed break-all`}>
                      {line}
                    </p>
                  );
                })
              )}
              <div ref={terminalEndRef} />
            </div>

          </div>

        </div>

      </main>
    </div>
  );
}