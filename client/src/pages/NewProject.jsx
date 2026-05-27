import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { projectAPI } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { GitBranch, FolderPlus, ArrowLeft, ArrowRight, Check, Layers, AlertCircle, Cpu, ShieldAlert } from 'lucide-react';

export default function NewProject() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // GitHub integration lists
  const [repos, setRepos] = useState([]);
  const [branches, setBranches] = useState([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [branchesLoading, setBranchesLoading] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [githubRepo, setGithubRepo] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');
  const [bundleId, setBundleId] = useState('');
  const [appStoreAppId, setAppStoreAppId] = useState('');
  const [xcodeCloudWorkflowId, setXcodeCloudWorkflowId] = useState('');

  // Fetch accessible repos on load
  useEffect(() => {
    projectAPI.getGithubRepos()
      .then(data => {
        setRepos(data || []);
        if (data && data.length > 0) {
          setGithubRepo(data[0].full_name || data[0].name);
          const simpleName = (data[0].full_name || data[0].name).split('/')[1];
          setName(simpleName || '');
        }
      })
      .catch(err => {
        console.error('Failed to load GitHub repos:', err);
        setError('Could not query GitHub account repos. Enter SCM parameters manually below.');
      })
      .finally(() => {
        setReposLoading(false);
      });
  }, []);

  // Fetch branches whenever repo selection changes
  useEffect(() => {
    if (!githubRepo) return;
    
    setBranchesLoading(true);
    projectAPI.getGithubBranches(githubRepo)
      .then(data => {
        setBranches(data || []);
        if (data && data.length > 0) {
          // Default to main or master if exists
          const defaultBranch = data.find(b => b.name === 'main' || b.name === 'master');
          setGithubBranch(defaultBranch ? defaultBranch.name : data[0].name);
        } else {
          setGithubBranch('main');
        }
      })
      .catch(err => {
        console.error('Failed to fetch SCM branches:', err);
        setBranches([]);
        setGithubBranch('main');
      })
      .finally(() => {
        setBranchesLoading(false);
      });
  }, [githubRepo]);

  const handleRepoChange = (repoName) => {
    setGithubRepo(repoName);
    const simpleName = repoName.split('/')[1];
    if (simpleName) {
      setName(simpleName.replace(/[^a-zA-Z0-9\s-]/g, ''));
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      name,
      githubRepo,
      githubBranch,
      bundleId,
      appStoreAppId,
      xcodeCloudWorkflowId
    };

    try {
      const newProj = await projectAPI.create(payload);
      navigate(`/projects/${newProj._id}`);
    } catch (err) {
      console.error('Connection failure:', err);
      setError(err.response?.data?.error || err.message || 'Failed to establish connected project.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-10 flex flex-col justify-start mt-16 text-left">
        
        {/* Navigation back link */}
        <Link 
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider mb-6"
        >
          <ArrowLeft size={14} />
          <span>Back to dashboard</span>
        </Link>

        {/* Header Header */}
        <div className="space-y-2 mb-8">
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Connect iOS Workspace</h2>
          <p className="text-sm text-slate-400 font-medium">Link your repository and configure integration parameters to establish a secure build cockpit.</p>
        </div>

        {/* Wizard Multi-Step Progress Indicators */}
        <div className="flex items-center gap-4 mb-8">
          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all border ${
              step >= 1 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step > 1 ? <Check size={12} className="stroke-[3]" /> : '1'}
            </span>
            <span className="text-xs font-bold text-slate-700">Repository</span>
          </div>

          <div className="h-px flex-1 bg-slate-200" />

          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all border ${
              step >= 2 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step > 2 ? <Check size={12} className="stroke-[3]" /> : '2'}
            </span>
            <span className="text-xs font-bold text-slate-700">Xcode Cloud</span>
          </div>

          <div className="h-px flex-1 bg-slate-200" />

          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all border ${
              step === 3 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              3
            </span>
            <span className="text-xs font-bold text-slate-700">Confirm</span>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl flex items-start gap-3 text-sm mb-6">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* Wizard Form Panels */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
          <AnimatePresence mode="wait">
            
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Source Control Mapping</h3>
                  <p className="text-xs text-slate-400 font-medium">Select the target iOS repository from your authenticated GitHub account.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">GitHub Repository</label>
                    {reposLoading ? (
                      <div className="h-11 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400 animate-pulse font-semibold">
                        Fetching your repositories...
                      </div>
                    ) : repos.length > 0 ? (
                      <select
                        value={githubRepo}
                        onChange={(e) => handleRepoChange(e.target.value)}
                        className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-700"
                      >
                        {repos.map(r => (
                          <option key={r.id} value={r.full_name || r.name}>{r.full_name || r.name}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="e.g. owner/ios-app"
                        value={githubRepo}
                        onChange={(e) => handleRepoChange(e.target.value)}
                        className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Workspace Name</label>
                      <input
                        type="text"
                        placeholder="e.g. NearMind App"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-700"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Target Branch</label>
                      {branchesLoading ? (
                        <div className="h-11 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400 animate-pulse font-semibold">
                          Fetching branches...
                        </div>
                      ) : branches.length > 0 ? (
                        <select
                          value={githubBranch}
                          onChange={(e) => setGithubBranch(e.target.value)}
                          className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-700"
                        >
                          {branches.map(b => (
                            <option key={b.name} value={b.name}>{b.name}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          placeholder="e.g. main"
                          value={githubBranch}
                          onChange={(e) => setGithubBranch(e.target.value)}
                          className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={!name || !githubRepo}
                    className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-xl disabled:opacity-50 text-sm transition-all shadow-sm active:scale-95"
                  >
                    <span>Next step</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Xcode Cloud Credentials</h3>
                  <p className="text-xs text-slate-400 font-medium">Configure Apple Developer credentials and workspace descriptors.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Bundle Identifier</label>
                    <input
                      type="text"
                      placeholder="e.g. com.spritle.nearmind"
                      value={bundleId}
                      onChange={(e) => setBundleId(e.target.value)}
                      className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">App Store App ID</label>
                      <input
                        type="text"
                        placeholder="e.g. 644910824"
                        value={appStoreAppId}
                        onChange={(e) => setAppStoreAppId(e.target.value)}
                        className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                      />
                      <span className="text-[10px] text-slate-400 font-medium">Found in App Store Connect general information page.</span>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Xcode Cloud Workflow ID</label>
                      <input
                        type="text"
                        placeholder="e.g. 5d5a2dcd-4933-41c3-bb0d-fdf3421ab791"
                        value={xcodeCloudWorkflowId}
                        onChange={(e) => setXcodeCloudWorkflowId(e.target.value)}
                        className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                      />
                      <span className="text-[10px] text-slate-400 font-medium">Found inside the Xcode Cloud build URL on ASC.</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 font-bold px-6 py-3 rounded-xl text-sm transition-all hover:bg-slate-50 active:scale-95"
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    disabled={!bundleId || !appStoreAppId || !xcodeCloudWorkflowId}
                    className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-xl disabled:opacity-50 text-sm transition-all shadow-sm active:scale-95"
                  >
                    <span>Next step</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Connection Blueprint</h3>
                  <p className="text-xs text-slate-400 font-medium">Confirm these configurations before saving the connected cockpit workspace.</p>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-400">Workspace Name</span>
                      <span className="text-slate-800 font-extrabold">{name}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-400">GitHub Repository</span>
                      <span className="text-slate-800 font-mono">{githubRepo}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-400">Compilation Branch</span>
                      <span className="text-slate-800 font-mono">{githubBranch}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-400">Bundle Identifier</span>
                      <span className="text-slate-800 font-mono">{bundleId}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-400">App Store App ID</span>
                      <span className="text-slate-800 font-mono">{appStoreAppId}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-slate-400">Xcode Cloud Workflow</span>
                      <span className="text-slate-800 font-mono truncate">{xcodeCloudWorkflowId}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-3 text-xs text-blue-700 text-left">
                  <Cpu size={18} className="text-blue-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">paddock.yml Generator</span>
                    <span className="block mt-0.5 leading-relaxed">Paddock will compile and save an initial `paddock.yml` configuration script in your database profile based on these parameters.</span>
                  </div>
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 border border-slate-200 bg-white text-slate-600 font-bold px-6 py-3 rounded-xl text-sm transition-all hover:bg-slate-50 active:scale-95"
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateProject}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-8 py-3 rounded-xl disabled:opacity-50 text-sm transition-all shadow-md shadow-blue-500/10 active:scale-95"
                  >
                    {loading ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving Workspace...
                      </span>
                    ) : (
                      <>
                        <Check size={14} className="stroke-[3]" />
                        <span>Confirm & Connect</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </main>
    </div>
  );
}