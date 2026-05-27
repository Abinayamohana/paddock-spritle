import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BuildCard from '../components/BuildCard';
import BuildConfirmModal from '../components/BuildConfirmModal';
import { projectAPI, buildAPI } from '../services/api';
import { motion } from 'framer-motion';
import { ArrowLeft, Play, Settings, GitBranch, Layers, AlertTriangle, RefreshCw, Cpu, ShieldAlert, Key } from 'lucide-react';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [builds, setBuilds] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [triggerLoading, setTriggerLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchProjectAndBuilds = async () => {
    try {
      const projData = await projectAPI.getOne(id);
      setProject(projData);

      const buildsData = await buildAPI.getProjectBuilds(id);
      setBuilds(buildsData || []);
    } catch (err) {
      console.error(err);
      setError('Failed to load project details and compilation history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchProjectAndBuilds();
  }, [id]);

  const handleLaunchBuild = async () => {
    setTriggerLoading(true);
    setError(null);

    try {
      const newBuild = await buildAPI.trigger(id);
      setModalOpen(false);
      // Immediately navigate to the build detail log cockpit
      navigate(`/builds/${newBuild._id}`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to trigger Apple Xcode Cloud build run.');
      setModalOpen(false);
    } finally {
      setTriggerLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 mt-16">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
          <span className="text-sm text-slate-400 font-bold uppercase tracking-wider">Loading project cockpit...</span>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 p-6 text-center mt-16">
          <AlertTriangle size={36} className="text-rose-500" />
          <h3 className="font-extrabold text-slate-800 text-lg">Project Unreachable</h3>
          <p className="text-slate-400 text-xs max-w-xs leading-relaxed font-medium">We could not locate this connected workspace in your developer account.</p>
          <Link to="/dashboard" className="text-xs bg-slate-900 text-white font-bold px-5 py-3 rounded-2xl active:scale-95 transition-all shadow-sm">
            Return to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const hasCredentials = project.assetCount > 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6 flex flex-col justify-start mt-16">
        
        {/* Navigation & Action Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-left">
          <div>
            <Link 
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider mb-2.5"
            >
              <ArrowLeft size={14} />
              <span>Back to Workspaces</span>
            </Link>
            
            <div className="flex items-center gap-3.5">
              <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">
                {project.name}
              </h2>
              <span className="text-xs text-slate-400 font-mono font-bold bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                <GitBranch size={12} />
                {project.githubBranch}
              </span>
            </div>
            
            <p className="text-xs text-slate-400 font-bold font-mono mt-1">
              {project.githubRepo}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link 
              to={`/projects/${project._id}/settings`}
              className="bg-white hover:bg-slate-50 border border-slate-200 p-3.5 rounded-2xl text-slate-600 hover:text-slate-800 transition-all flex items-center justify-center shadow-sm active:scale-95"
              title="Workspace settings"
            >
              <Settings size={16} className="stroke-[2.5]" />
            </Link>

            <button 
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-6 py-3.5 rounded-2xl shadow-md shadow-blue-500/10 transition-all active:scale-95 text-sm"
            >
              <Play size={14} className="fill-white stroke-none" />
              <span>Dispatch Build</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-150 text-rose-700 p-4 rounded-2xl flex items-start gap-3 text-sm text-left">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-500" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* Credentials Missing Warning Banner */}
        {!hasCredentials && (
          <div className="border-2 border-amber-200 bg-amber-50/50 rounded-3xl p-6 text-left flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
            <div className="space-y-1 max-w-2xl">
              <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-amber-600 uppercase tracking-widest bg-amber-100 px-2 py-0.5 rounded border border-amber-250">
                ⚠️ Signing Credentials Pending
              </span>
              <h3 className="font-extrabold text-lg text-slate-800">App Store Connect API Key Missing</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                Before launching a compilation run, secure your App Store Connect .p8 developer private key in the vault. Xcode Cloud requires authorization signatures to allocate macOS runners.
              </p>
            </div>
            
            <Link 
              to={`/projects/${project._id}/settings?tab=credentials`}
              className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 py-3 rounded-2xl text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all shrink-0 flex items-center gap-1.5"
            >
              <Key size={14} />
              <span>Upload Credentials</span>
            </Link>
          </div>
        )}

        {/* Main Timeline Workspace */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-lg text-left">Compilation Pipeline Run History</h3>
            <button 
              onClick={fetchProjectAndBuilds}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-sm"
              title="Refresh timeline"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          {builds.length === 0 ? (
            /* Empty state history card */
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm max-w-md mx-auto space-y-4">
              <div className="mx-auto w-12 h-12 bg-slate-50 border border-slate-100 text-slate-400 rounded-2xl flex items-center justify-center">
                <Cpu size={22} />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-800 text-sm">No compilations yet</h4>
                <p className="text-slate-400 text-xs mt-1.5 leading-relaxed font-medium">No builds have been dispatched yet for this connected workspace. Secure credentials and click Dispatch Build to start.</p>
              </div>
            </div>
          ) : (
            /* Compilations Card list */
            <div className="space-y-4.5">
              {builds.map((build) => (
                <BuildCard key={build._id} build={build} />
              ))}
            </div>
          )}
        </div>

      </main>

      {/* Build Dispatch confirmation Modal popover */}
      <BuildConfirmModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleLaunchBuild}
        project={project}
        loading={triggerLoading}
      />
    </div>
  );
}