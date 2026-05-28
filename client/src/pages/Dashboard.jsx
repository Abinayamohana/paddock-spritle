import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectAPI, buildAPI } from '../services/api';
import Navbar from '../components/Navbar';
import PlatformBadge from '../components/PlatformBadge';
import BuildStatusBadge from '../components/BuildStatusBadge';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderPlus, GitBranch, ArrowRight, Layers, Cpu, Search, RefreshCw, Smartphone, ExternalLink, Terminal } from 'lucide-react';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [builds, setBuilds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // all, ios, android

  const fetchDashboardData = async () => {
    try {
      const projectsData = await projectAPI.getAll();
      setProjects(projectsData || []);

      const buildsData = await buildAPI.getAllBuilds();
      setBuilds(buildsData || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getDuration = (build) => {
    if (!build.startedAt) return '—';
    const start = new Date(build.startedAt);
    const end = build.finishedAt ? new Date(build.finishedAt) : new Date();
    const diffMs = end - start;
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    return `${diffMins}m ${diffSecs}s`;
  };

  const filteredBuilds = builds.filter(b => {
    const matchesSearch = 
      b.projectId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      b.projectId?.githubRepo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.buildNumber?.toString().includes(searchQuery);
      
    const matchesTab = 
      activeTab === 'all' || 
      (activeTab === 'ios' && b.platform === 'ios') || 
      (activeTab === 'android' && b.platform === 'android');

    return matchesSearch && matchesTab;
  });

  const activeBuildsCount = builds.filter(b => ['queued', 'in_progress'].includes(b.status)).length;
  const successRate = builds.length > 0 
    ? Math.round((builds.filter(b => b.status === 'success').length / builds.length) * 100) 
    : 100;

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-8 mt-16 text-left">
        
        {/* Title & Onboarding Button */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Compilation Cockpit</h2>
            <p className="text-sm text-slate-400 font-medium">Monitor credentials, dispatch cloud compilation runs, and review multi-platform releases.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              className="p-3 text-slate-400 hover:text-slate-650 bg-white border border-slate-200 rounded-2xl shadow-sm hover:bg-slate-50 transition-colors active:scale-95"
              title="Refresh builds"
            >
              <RefreshCw size={15} />
            </button>
            <Link 
              to="/projects/new"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-5 py-3.5 rounded-2xl shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm animate-fade-in"
            >
              <FolderPlus size={16} />
              <span>Connect Project</span>
            </Link>
          </div>
        </div>

        {/* Global Statistics Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Connected Repos</span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-3xl font-extrabold text-slate-800">{projects.length}</span>
              <span className="text-xs text-slate-400 font-semibold">Active Workspace</span>
            </div>
          </div>
          
          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Build Runs</span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-3xl font-extrabold text-slate-800">{builds.length}</span>
              <span className="text-xs text-slate-400 font-semibold">Dispatched</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-violet-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Active Compiles</span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-3xl font-extrabold text-slate-800">{activeBuildsCount}</span>
              <span className="text-xs text-slate-400 font-semibold">Running</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Success Rate</span>
            <div className="flex items-baseline gap-1 mt-1.5 text-emerald-600 font-extrabold">
              <span className="text-3xl font-extrabold">{successRate}%</span>
              <span className="text-xs text-emerald-500 font-semibold ml-1">Succeeded</span>
            </div>
          </div>
        </div>

        {/* Filters and Navigation */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200 rounded-3xl p-4.5 shadow-sm">
          {/* Platform filter tabs */}
          <div className="flex items-center bg-slate-100 p-1.5 rounded-2xl shrink-0">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-450 hover:text-slate-700'
              }`}
            >
              All Builds
            </button>
            <button
              onClick={() => setActiveTab('ios')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'ios' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-450 hover:text-slate-700'
              }`}
            >
              iOS
            </button>
            <button
              onClick={() => setActiveTab('android')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                activeTab === 'android' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-450 hover:text-slate-700'
              }`}
            >
              Android
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-md w-full">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Search by project, repository or run..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
            />
          </div>
        </div>

        {/* Two-Column Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Left Column: Build Pipeline History */}
          <div className="lg:col-span-8 space-y-4">
            <h3 className="font-extrabold text-slate-800 text-lg">Build Pipeline Runs</h3>
            
            {loading ? (
              <div className="py-20 bg-white border border-slate-200 rounded-3xl flex flex-col items-center justify-center space-y-4">
                <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
                <span className="text-sm font-bold text-slate-400 uppercase tracking-wide">Loading Build Pipelines...</span>
              </div>
            ) : builds.length === 0 ? (
              /* Empty state onboarding card */
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200 rounded-3xl p-10 md:p-16 text-center shadow-sm max-w-xl mx-auto space-y-6"
              >
                <div className="mx-auto w-16 h-16 bg-blue-50 border border-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
                  <Layers size={28} className="stroke-[2]" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">No builds yet</h3>
                  <p className="text-slate-400 text-xs max-w-sm mx-auto leading-relaxed font-medium">
                    Paddock securely orchestrates iOS builds via Xcode Cloud and Android builds via GitHub Actions. Let's connect a project to deploy your first release!
                  </p>
                </div>
                <Link 
                  to="/projects/new"
                  className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-2xl shadow-md text-sm transition-all active:scale-95"
                >
                  <span>Generate your first build →</span>
                </Link>
              </motion.div>
            ) : filteredBuilds.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-3xl py-16 text-center text-slate-450 font-bold text-sm shadow-sm">
                No builds match your filters.
              </div>
            ) : (
              /* Compilations Card list */
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {filteredBuilds.map((build, index) => {
                    const start = new Date(build.createdAt);
                    const timeFormatted = start.toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    });

                    return (
                      <motion.div 
                        key={build._id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.2 }}
                        className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                      >
                        
                        {/* Build Identity Info */}
                        <div className="flex flex-col md:flex-row md:items-center gap-5">
                          {/* Left: Platform Indicator Icon */}
                          <div className="flex items-center gap-4.5">
                            <div className="flex flex-col items-start gap-1">
                              <div className="flex items-center gap-2.5">
                                <span className="font-extrabold text-slate-850 hover:text-blue-600 transition-colors text-base">
                                  {build.projectId?.name || 'Workspace'}
                                </span>
                                <span className="font-mono text-xs text-slate-400 font-bold">
                                  #{build.buildNumber}
                                </span>
                                <PlatformBadge platform={build.platform} />
                              </div>

                              <div className="flex items-center gap-3 text-xs text-slate-400 font-semibold font-mono">
                                <span className="flex items-center gap-1">
                                  <GitBranch size={12} />
                                  {build.projectId?.githubBranch || 'main'}
                                </span>
                                <span>{timeFormatted}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Mid: Compilation Details */}
                        <div className="grid grid-cols-2 md:flex md:items-center gap-5 md:gap-8 text-xs font-semibold text-slate-500">
                          <div className="flex flex-col">
                            <span className="text-slate-400">Duration</span>
                            <span className="text-slate-700 font-extrabold font-mono mt-0.5">{getDuration(build)}</span>
                          </div>
                          
                          <div className="flex flex-col">
                            <span className="text-slate-400">Engine Status</span>
                            <div className="mt-0.5">
                              <BuildStatusBadge status={build.status} />
                            </div>
                          </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end pt-3 md:pt-0 border-t md:border-none border-slate-100">
                          {build.status === 'success' && build.platform === 'android' && build.firebaseLink && (
                            <a 
                              href={build.firebaseLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 border border-emerald-250 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-extrabold rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
                              title="Open Firebase App Distribution release link"
                            >
                              <Smartphone size={13} />
                              <span>Firebase Release</span>
                            </a>
                          )}

                          {build.status === 'success' && build.platform === 'ios' && build.testflightLink && (
                            <a 
                              href={build.testflightLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 border border-amber-250 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-extrabold rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
                              title="Open Apple TestFlight public link"
                            >
                              <ExternalLink size={13} />
                              <span>TestFlight Invite</span>
                            </a>
                          )}

                          <Link
                            to={`/builds/${build._id}`}
                            className="px-4 py-2 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-650 hover:text-slate-800 text-xs font-extrabold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
                          >
                            <Terminal size={13} />
                            <span>Logs Console</span>
                            <ArrowRight size={12} className="stroke-[2.5]" />
                          </Link>
                        </div>

                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Right Column: Connected Workspaces (Rerun/Trigger panel) */}
          <div className="lg:col-span-4 space-y-4 text-left">
            <h3 className="font-extrabold text-slate-800 text-lg">Connected Workspaces</h3>
            
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/40 rounded-full blur-3xl pointer-events-none" />
              
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <div className="w-5 h-5 border-2 border-slate-250 border-t-blue-500 rounded-full animate-spin" />
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Syncing workspaces...</span>
                </div>
              ) : projects.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs font-semibold">
                  No active workspaces connected yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-1">
                  {projects.map((proj) => (
                    <div key={proj._id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group">
                      <div className="space-y-1">
                        <Link 
                          to={`/projects/${proj._id}`}
                          className="font-extrabold text-slate-850 hover:text-blue-600 transition-colors text-sm block"
                        >
                          {proj.name}
                        </Link>
                        <span className="font-mono text-[10px] text-slate-450 block truncate max-w-[200px]" title={proj.githubRepo}>
                          {proj.githubRepo}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="inline-flex items-center gap-1 font-mono text-[9px] text-slate-500 font-bold bg-slate-50 border border-slate-200/80 px-1.5 py-0.5 rounded-md">
                            <GitBranch size={10} className="text-slate-400" />
                            {proj.githubBranch}
                          </span>
                          <PlatformBadge platform={proj.platform || 'ios'} />
                        </div>
                      </div>
                      
                      <Link 
                        to={`/projects/${proj._id}`}
                        className="p-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 group-hover:border-blue-200 text-slate-500 group-hover:text-blue-600 rounded-xl transition-all shadow-sm shrink-0 flex items-center justify-center"
                        title="Open project cockpit to rerun build"
                      >
                        <ArrowRight size={14} className="stroke-[2.5]" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}