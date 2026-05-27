import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectAPI } from '../services/api';
import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';
import { FolderPlus, GitBranch, ArrowRight, Layers, FileText, Cpu, CheckCircle2, Search, ArrowUpRight } from 'lucide-react';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    projectAPI.getAll()
      .then(data => {
        setProjects(data);
      })
      .catch(err => {
        console.error('Failed to load projects:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.githubRepo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-8 mt-16">
        
        {/* Title & Onboarding Button */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="text-left">
            <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Projects Cockpit</h2>
            <p className="text-sm text-slate-400 font-medium">Manage credentials, configure YAML pipelines, and dispatch cloud compilation runs.</p>
          </div>
          
          <Link 
            to="/projects/new"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-5 py-3 rounded-2xl shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm"
          >
            <FolderPlus size={16} />
            <span>Connect Project</span>
          </Link>
        </div>

        {/* Global Statistics Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm text-left relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Connected Repos</span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-3xl font-extrabold text-slate-800">{projects.length}</span>
              <span className="text-xs text-slate-400 font-semibold">Active SCM</span>
            </div>
          </div>
          
          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm text-left relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Build Runs</span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-3xl font-extrabold text-slate-800">
                {projects.reduce((acc, curr) => acc + (curr.buildCount || 0), 0)}
              </span>
              <span className="text-xs text-slate-400 font-semibold">Dispatched</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm text-left relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-violet-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Free Xcode Cloud Hours</span>
            <div className="flex items-baseline gap-1 mt-1.5">
              <span className="text-3xl font-extrabold text-slate-800">25.0</span>
              <span className="text-xs text-slate-400 font-semibold">hrs / month</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-sm text-left relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-full blur-2xl opacity-50 -mr-6 -mt-6 pointer-events-none" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Vault Security</span>
            <div className="flex items-baseline gap-1 mt-1.5 text-emerald-600 font-extrabold">
              <span className="text-xl">AES-256</span>
              <span className="text-xs text-emerald-500 font-semibold ml-1">Encrypted</span>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        {projects.length > 0 && (
          <div className="relative max-w-md w-full text-left">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="Search connected projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
            />
          </div>
        )}

        {/* Projects List Grid */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-4">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wide">Loading Connected Workspaces...</span>
          </div>
        ) : projects.length === 0 ? (
          /* Empty state onboarding card */
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-3xl p-10 md:p-16 text-center shadow-premium max-w-xl mx-auto space-y-6"
          >
            <div className="mx-auto w-16 h-16 bg-blue-50 border border-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
              <Layers size={28} className="stroke-[2]" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-slate-800 tracking-tight">Connect your first project</h3>
              <p className="text-slate-400 text-xs max-w-sm mx-auto leading-relaxed font-medium">
                Paddock bridges App Store Connect with GitHub repositories. Secure your credentials, write a paddock.yml, and run compilations inside Apple's Mac fleet.
              </p>
            </div>
            <Link 
              to="/projects/new"
              className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-2xl shadow-md text-sm transition-all active:scale-95"
            >
              <span>Connect Project now</span>
              <ArrowRight size={14} />
            </Link>
          </motion.div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl py-16 text-center text-slate-400 font-medium">
            No projects matched "{searchQuery}"
          </div>
        ) : (
          /* Projects grid listing */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <motion.div 
                key={project._id}
                whileHover={{ y: -4 }}
                className="bg-white border border-slate-200 hover:border-blue-500/30 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between text-left"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[10px] uppercase font-bold text-blue-600 tracking-wider bg-blue-50 border border-blue-100/50 px-2.5 py-0.5 rounded-md">
                      Xcode Cloud Project
                    </span>
                    <span className="text-xs text-slate-400 font-mono font-bold flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 border border-slate-100 rounded-md">
                      <GitBranch size={12} className="text-slate-400" />
                      {project.githubBranch}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-xl text-slate-800 leading-tight truncate">
                    {project.name}
                  </h3>
                  <p className="text-xs font-bold text-slate-400 font-mono truncate mt-1">
                    {project.githubRepo}
                  </p>

                  <div className="h-px bg-slate-100 my-4" />

                  <div className="space-y-2 text-xs font-semibold text-slate-500">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Bundle Identifier</span>
                      <span className="font-mono text-slate-600 truncate max-w-[170px]">{project.bundleId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Credential Vault</span>
                      <span className="text-slate-600 font-bold flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${project.assetCount > 0 ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`} />
                        {project.assetCount > 0 ? 'Linked ASC (.p8)' : 'Pending (.p8)'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Runs</span>
                      <span className="text-slate-700 font-extrabold">{project.buildCount || 0} runs</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <Link 
                    to={`/projects/${project._id}`}
                    className="flex-1 text-center bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-3 rounded-xl transition-all shadow-sm active:scale-95"
                  >
                    Open Cockpit
                  </Link>
                  <Link 
                    to={`/projects/${project._id}/settings`}
                    className="bg-slate-50 hover:bg-slate-100 border border-slate-200/80 p-3 rounded-xl transition-colors text-slate-500 flex items-center justify-center hover:text-slate-700"
                    title="Credentials and Assets"
                  >
                    <FolderPlus size={14} className="stroke-[2.5]" />
                  </Link>
                </div>

              </motion.div>
            ))}
          </div>
        )}

      </main>
    </div>
  );
}