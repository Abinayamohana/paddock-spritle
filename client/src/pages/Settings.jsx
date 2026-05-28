import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import YamlEditor from '../components/YamlEditor';
import CertUpload from '../components/CertUpload';
import AndroidCertUpload from '../components/AndroidCertUpload';
import { projectAPI } from '../services/api';
import { ArrowLeft, Save, Sliders, FileCode, Shield, Trash2, ShieldAlert, CheckCircle2, AlertTriangle, Key } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Settings() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'general');
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [githubBranch, setGithubBranch] = useState('');
  const [bundleId, setBundleId] = useState('');
  const [appStoreAppId, setAppStoreAppId] = useState('');
  const [xcodeCloudWorkflowId, setXcodeCloudWorkflowId] = useState('');
  const [yamlConfig, setYamlConfig] = useState('');

  // Fetch project details
  const fetchProjectDetails = async () => {
    try {
      const data = await projectAPI.getOne(id);
      setProject(data);
      setName(data.name);
      setGithubBranch(data.githubBranch);
      setBundleId(data.bundleId);
      setAppStoreAppId(data.appStoreAppId);
      setXcodeCloudWorkflowId(data.xcodeCloudWorkflowId || '');
      setYamlConfig(data.yamlConfig || '');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch connected workspace details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchProjectDetails();
  }, [id]);

  const handleUpdateDetails = async (e) => {
    if (e) e.preventDefault();
    setSaveLoading(true);
    setError(null);
    setSuccess(null);

    const payload = {
      name,
      githubBranch,
      bundleId,
      appStoreAppId,
      xcodeCloudWorkflowId,
      yamlConfig
    };

    try {
      await projectAPI.update(id, payload);
      setSuccess('Workspace parameters compiled and saved successfully!');
      fetchProjectDetails();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to update workspace parameters.');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Are you absolutely sure you want to purge this connected workspace? All build history, logs, and vaulted private keys will be permanently destroyed.')) {
      return;
    }

    setDeleteLoading(true);
    setError(null);

    try {
      await projectAPI.delete(id);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setError('Failed to delete workspace.');
      setDeleteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center space-y-4 mt-16">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
          <span className="text-sm text-slate-400 font-bold uppercase tracking-wider">Loading configurations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 flex flex-col justify-start mt-16 text-left">
        
        {/* Navigation back link */}
        <Link 
          to={`/projects/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-wider mb-6"
        >
          <ArrowLeft size={14} />
          <span>Back to workspace cockpit</span>
        </Link>

        {/* Header Title */}
        <div className="space-y-2 mb-8">
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Workspace Configuration</h2>
          <p className="text-sm text-slate-400 font-medium">Fine-tune compiler variables, customize pipeline YAML files, and link credential assets.</p>
        </div>

        {/* Notifications and Alerts */}
        {error && (
          <div className="bg-rose-50 border border-rose-150 text-rose-700 p-4 rounded-2xl flex items-start gap-3 text-sm mb-6">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-500" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-4 rounded-2xl flex items-start gap-3 text-sm mb-6">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />
            <p className="font-semibold">{success}</p>
          </div>
        )}

        {/* Configuration Cockpit Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Navigation Tabs Panel */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-1.5 h-fit">
            <button
              onClick={() => setActiveTab('general')}
              className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all text-left ${
                activeTab === 'general' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Sliders size={14} />
              <span>General Settings</span>
            </button>

            <button
              onClick={() => setActiveTab('yaml')}
              className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all text-left ${
                activeTab === 'yaml' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileCode size={14} />
              <span>paddock.yml config</span>
            </button>

            <button
              onClick={() => setActiveTab('credentials')}
              className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all text-left ${
                activeTab === 'credentials' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Shield size={14} />
              <span>Signing Credentials</span>
            </button>

            <button
              onClick={() => setActiveTab('danger')}
              className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all text-left ${
                activeTab === 'danger' ? 'bg-rose-50 text-rose-600 border border-rose-100/50' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Trash2 size={14} />
              <span>Danger Zone</span>
            </button>
          </div>

          {/* Configuration Form panels */}
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm">
            
            {activeTab === 'general' && (
              <form onSubmit={handleUpdateDetails} className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">General SCM Settings</h3>
                  <p className="text-xs text-slate-400 font-medium">Fine-tune connected GitHub repository variables and pipeline branches.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Workspace Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-700"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Target Compilation Branch</label>
                    <input
                      type="text"
                      value={githubBranch}
                      onChange={(e) => setGithubBranch(e.target.value)}
                      className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                    />
                  </div>
                </div>

                <div className="h-px bg-slate-100" />

                {project?.platform === 'android' ? (
                  <>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">Android Build Settings</h3>
                      <p className="text-xs text-slate-400 font-medium">Android build system and package settings.</p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Package Name</label>
                      <input
                        type="text"
                        value={bundleId}
                        onChange={(e) => setBundleId(e.target.value)}
                        className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                        placeholder="e.g. com.example.app"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">Xcode Cloud Settings</h3>
                      <p className="text-xs text-slate-400 font-medium">Apple Developer Portal credentials linked for compiler tasks.</p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Bundle Identifier</label>
                      <input
                        type="text"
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
                          value={appStoreAppId}
                          onChange={(e) => setAppStoreAppId(e.target.value)}
                          className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Xcode Cloud Workflow ID</label>
                        <input
                          type="text"
                          value={xcodeCloudWorkflowId}
                          onChange={(e) => setXcodeCloudWorkflowId(e.target.value)}
                          className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-slate-700"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={saveLoading}
                    className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-xl disabled:opacity-50 text-sm transition-all shadow-sm active:scale-95"
                  >
                    {saveLoading ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving...
                      </span>
                    ) : (
                      <>
                        <Save size={14} />
                        <span>Save settings</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'yaml' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Customize paddock.yml</h3>
                  <p className="text-xs text-slate-400 font-medium">Save customized configurations and environment variables used during build dispatches.</p>
                </div>

                <YamlEditor value={yamlConfig} onChange={setYamlConfig} />

                <div className="pt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleUpdateDetails}
                    disabled={saveLoading}
                    className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3 rounded-xl disabled:opacity-50 text-sm transition-all shadow-sm active:scale-95"
                  >
                    {saveLoading ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving Configuration...
                      </span>
                    ) : (
                      <>
                        <Save size={14} />
                        <span>Save YAML config</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'credentials' && (
              project?.platform === 'android' ? (
                <AndroidCertUpload projectId={id} onUploadSuccess={fetchProjectDetails} />
              ) : (
                <CertUpload projectId={id} onUploadSuccess={fetchProjectDetails} />
              )
            )}

            {activeTab === 'danger' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-rose-600 flex items-center gap-2">
                    <ShieldAlert size={18} />
                    <span>Danger Zone Area</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">Destructive workspace actions. These settings cannot be reverted.</p>
                </div>

                <div className="bg-rose-50/50 border border-rose-150 rounded-2xl p-5 text-left space-y-4">
                  <h4 className="font-extrabold text-sm text-slate-800">Purge Connected Workspace</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-medium">
                    This will permanently disconnect this project workspace from Paddock. It will instantly erase all compilation run histories, build metrics, and vaulted Apple Developer API private key credentials. This action is final.
                  </p>
                  
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    disabled={deleteLoading}
                    className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-3 rounded-xl disabled:opacity-50 text-xs transition-all shadow-sm active:scale-95"
                  >
                    {deleteLoading ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Purging Workspace...
                      </span>
                    ) : (
                      <>
                        <Trash2 size={14} />
                        <span>Delete Connected Workspace</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>

      </main>
    </div>
  );
}