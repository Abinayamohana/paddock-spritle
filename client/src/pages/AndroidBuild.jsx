import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PlatformSelector from '../components/PlatformSelector';
import AndroidCredentials from '../components/AndroidCredentials';
import YamlEditor from '../components/YamlEditor';
import { projectAPI, assetAPI, buildAPI } from '../services/api';
import { ArrowLeft, ArrowRight, Check, AlertCircle, Cpu, ShieldAlert, Sparkles, Server } from 'lucide-react';

export default function AndroidBuild() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // GitHub integration lists
  const [repos, setRepos] = useState([]);
  const [branches, setBranches] = useState([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [branchesLoading, setBranchesLoading] = useState(false);

  // Step 1: Platform State
  const [platform, setPlatform] = useState('android'); // ios or android

  // Step 2: Repository Info
  const [name, setName] = useState('');
  const [githubRepo, setGithubRepo] = useState('');
  const [githubBranch, setGithubBranch] = useState('main');

  // Step 3: Platform Credentials
  // Android Signing
  const [keystoreFile, setKeystoreFile] = useState(null);
  const [keystoreFileName, setKeystoreFileName] = useState('');
  const [keystoreFileData, setKeystoreFileData] = useState(''); // base64 string
  const [alias, setAlias] = useState('');
  const [keyPassword, setKeyPassword] = useState('');
  const [storePassword, setStorePassword] = useState('');
  
  // Android Firebase App Distribution
  const [firebaseAppId, setFirebaseAppId] = useState('');
  const [firebaseJson, setFirebaseJson] = useState('');
  const [firebaseJsonName, setFirebaseJsonName] = useState('');
  const [testerGroups, setTesterGroups] = useState('qa-team, beta-testers');
  const [releaseNotes, setReleaseNotes] = useState('Latest build from Paddock');

  // iOS App Store / Xcode Cloud Credentials
  const [bundleId, setBundleId] = useState('');
  const [appStoreAppId, setAppStoreAppId] = useState('');
  const [xcodeCloudWorkflowId, setXcodeCloudWorkflowId] = useState('');
  const [p8FileText, setP8FileText] = useState('');
  const [p8FileName, setP8FileName] = useState('');

  // Step 4: YAML Config
  const [yamlConfig, setYamlConfig] = useState('');

  // Fetch repos on load
  useEffect(() => {
    projectAPI.getGithubRepos()
      .then(data => {
        setRepos(data || []);
        if (data && data.length > 0) {
          const defaultRepo = data[0].full_name || data[0].name;
          setGithubRepo(defaultRepo);
          const simpleName = defaultRepo.split('/')[1];
          setName(simpleName || '');
        }
      })
      .catch(err => {
        console.error('Failed to load GitHub repos:', err);
        setError('Could not fetch GitHub account repositories.');
      })
      .finally(() => {
        setReposLoading(false);
      });
  }, []);

  // Fetch branches when repo changes
  useEffect(() => {
    if (!githubRepo) return;
    
    setBranchesLoading(true);
    projectAPI.getGithubBranches(githubRepo)
      .then(data => {
        setBranches(data || []);
        if (data && data.length > 0) {
          const defaultBranch = data.find(b => b === 'main' || b === 'master' || b.name === 'main');
          setGithubBranch(defaultBranch ? (defaultBranch.name || defaultBranch) : (data[0].name || data[0]));
        } else {
          setGithubBranch('main');
        }
      })
      .catch(err => {
        console.error('Failed to fetch branches:', err);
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

  // Generate initial paddock.yml dynamically
  const generateDefaultYaml = () => {
    if (platform === 'android') {
      const pName = name ? name.replace(/\s+/g, '-').toLowerCase() : 'my-app';
      return `android:
  package_name: com.${pName}
  build_type: apk             # apk or aab
  gradle_command: ./gradlew assembleRelease
  java_version: 17
  node_version: 20            # only if react native

signing:
  keystore_secret: KEYSTORE_FILE
  key_alias_secret: KEY_ALIAS
  key_password_secret: KEY_PASSWORD
  store_password_secret: STORE_PASSWORD

firebase:
  app_id: "${firebaseAppId || '1:123456789:android:abc123'}"
  service_account_secret: FIREBASE_SERVICE_ACCOUNT
  tester_groups: "${testerGroups || 'qa-team, beta-testers'}"
  release_notes: "${releaseNotes || 'Latest build from Paddock'}"

project:
  repo: ${githubRepo}
  branch: ${githubBranch}
`;
    } else {
      return `project:
  name: ${name.replace(/\s+/g, '-').toLowerCase()}
  repo: ${githubRepo}
  branch: ${githubBranch}

xcode_cloud:
  workflow_id: "${xcodeCloudWorkflowId || '5d5a2dcd-4933-41c3-bb0d-fdf3421ab791'}"
  app_id: "${appStoreAppId || '644910824'}"

app_store_connect:
  key_id: PLACEHOLDER_KEY_ID
  issuer_id: PLACEHOLDER_ISSUER_ID
  private_key_secret_name: APP_STORE_CONNECT_PRIVATE_KEY
`;
    }
  };

  const handleNextStep = () => {
    if (step === 3) {
      setYamlConfig(generateDefaultYaml());
    }
    setStep(prev => prev + 1);
  };

  const handleP8Upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setP8FileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      // Decode p8 file contents
      const text = event.target.result;
      const base64 = btoa(text);
      setP8FileText(base64);
    };
    reader.readAsText(file);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      name,
      githubRepo,
      githubBranch,
      bundleId: platform === 'ios' ? bundleId : `com.${name.replace(/\s+/g, '-').toLowerCase()}`,
      appStoreAppId: platform === 'ios' ? appStoreAppId : 'android-app-id',
      xcodeCloudWorkflowId: platform === 'ios' ? xcodeCloudWorkflowId : 'android-workflow-id',
      yamlConfig,
      platform
    };

    try {
      // 1. Create project
      const newProj = await projectAPI.create(payload);
      const projectId = newProj._id;

      // 2. Upload Platform-specific Credentials
      if (platform === 'android') {
        if (keystoreFileData) {
          await assetAPI.uploadKeystore(
            projectId,
            keystoreFileName || 'release.keystore',
            keystoreFileData,
            alias,
            storePassword,
            keyPassword
          );
        }
        if (firebaseJson) {
          await assetAPI.uploadFirebaseServiceAccount(
            projectId,
            firebaseJsonName || 'firebase-service-account.json',
            firebaseJson
          );
        }
        
        // 3. Dispatch initial Android compilation build
        const initialBuild = await buildAPI.triggerAndroid(projectId, {
          buildType: 'apk',
          javaVersion: '17',
          nodeVersion: '20'
        });
        navigate(`/builds/${initialBuild._id}`);
      } else {
        // iOS key upload
        if (p8FileText) {
          await assetAPI.uploadAppStoreKey(
            projectId,
            p8FileName || 'AuthKey_API.p8',
            p8FileText
          );
        }
        
        // 3. Dispatch initial iOS compilation build
        const initialBuild = await buildAPI.trigger(projectId);
        navigate(`/builds/${initialBuild._id}`);
      }

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || err.message || 'Failed to establish cockpit workspace.');
    } finally {
      setLoading(false);
    }
  };

  const isCredentialsFormValid = () => {
    if (platform === 'android') {
      return keystoreFileData && alias && keyPassword && storePassword && firebaseAppId && firebaseJson;
    } else {
      return bundleId && appStoreAppId && xcodeCloudWorkflowId && p8FileText;
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-10 flex flex-col justify-start mt-16 text-left">
        
        {/* Navigation */}
        <Link 
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-650 transition-colors uppercase tracking-wider mb-6"
        >
          <ArrowLeft size={14} />
          <span>Back to Cockpit</span>
        </Link>

        {/* Title */}
        <div className="space-y-2 mb-8">
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Connect Connected Workspace</h2>
          <p className="text-sm text-slate-400 font-medium">Link your repository branch and upload vault credentials to instantiate a pipeline compiler.</p>
        </div>

        {/* Multi-step progress bar */}
        <div className="flex flex-wrap items-center gap-4 mb-8">
          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
              step >= 1 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step > 1 ? <Check size={12} className="stroke-[3]" /> : '1'}
            </span>
            <span className="text-xs font-bold text-slate-700">Platform</span>
          </div>

          <div className="h-px w-8 bg-slate-200" />

          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
              step >= 2 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step > 2 ? <Check size={12} className="stroke-[3]" /> : '2'}
            </span>
            <span className="text-xs font-bold text-slate-700">Repository</span>
          </div>

          <div className="h-px w-8 bg-slate-200" />

          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
              step >= 3 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step > 3 ? <Check size={12} className="stroke-[3]" /> : '3'}
            </span>
            <span className="text-xs font-bold text-slate-700">Credentials</span>
          </div>

          <div className="h-px w-8 bg-slate-200" />

          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
              step >= 4 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              {step > 4 ? <Check size={12} className="stroke-[3]" /> : '4'}
            </span>
            <span className="text-xs font-bold text-slate-700">YAML Pipeline</span>
          </div>

          <div className="h-px w-8 bg-slate-200" />

          <div className="flex items-center gap-2">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
              step === 5 ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-400'
            }`}>
              5
            </span>
            <span className="text-xs font-bold text-slate-700">Trigger</span>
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
          
          {/* Step 1: Platform Selection */}
          {step === 1 && (
            <div className="space-y-6">
              <PlatformSelector selectedPlatform={platform} onSelect={setPlatform} />
              
              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-2xl text-sm transition-all active:scale-95 shadow-md shadow-slate-950/10"
                >
                  <span>Select platform</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Repository Settings */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Source Control Mapping</h3>
                <p className="text-xs text-slate-400 font-medium">Select the target mobile app repository and compile branch from GitHub SCM access.</p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">GitHub Repository</label>
                  {reposLoading ? (
                    <div className="h-11 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400 animate-pulse font-semibold">
                      Fetching write-accessible repositories...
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
                      placeholder="e.g. owner/android-app"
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
                      placeholder="e.g. Quantum Wallet"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-700"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Compile Branch</label>
                    {branchesLoading ? (
                      <div className="h-11 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400 animate-pulse font-semibold">
                        Fetching SCM branches...
                      </div>
                    ) : branches.length > 0 ? (
                      <select
                        value={githubBranch}
                        onChange={(e) => setGithubBranch(e.target.value)}
                        className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-700"
                      >
                        {branches.map(b => (
                          <option key={b} value={b}>{b}</option>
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

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 border border-slate-200 bg-white text-slate-650 font-extrabold px-5 py-3 rounded-2xl text-xs hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={!name || !githubRepo}
                  className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-2xl text-sm transition-all active:scale-95 disabled:opacity-50"
                >
                  <span>Select repository</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Platform Specific Credentials Upload */}
          {step === 3 && (
            <div className="space-y-6">
              {platform === 'android' ? (
                <AndroidCredentials 
                  keystoreFile={keystoreFile} setKeystoreFile={setKeystoreFile}
                  keystoreFileName={keystoreFileName} setKeystoreFileName={setKeystoreFileName}
                  keystoreFileData={keystoreFileData} setKeystoreFileData={setKeystoreFileData}
                  alias={alias} setAlias={setAlias}
                  keyPassword={keyPassword} setKeyPassword={setKeyPassword}
                  storePassword={storePassword} setStorePassword={setStorePassword}
                  firebaseAppId={firebaseAppId} setFirebaseAppId={setFirebaseAppId}
                  firebaseJson={firebaseJson} setFirebaseJson={setFirebaseJson}
                  firebaseJsonName={firebaseJsonName} setFirebaseJsonName={setFirebaseJsonName}
                  testerGroups={testerGroups} setTesterGroups={setTesterGroups}
                  releaseNotes={releaseNotes} setReleaseNotes={setReleaseNotes}
                />
              ) : (
                <div className="space-y-6 text-left">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Xcode Cloud Credentials</h3>
                    <p className="text-xs text-slate-400 font-medium">Configure Apple Developer parameters and App Store credentials.</p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Bundle Identifier</label>
                      <input 
                        type="text" 
                        placeholder="e.g. com.example.nearmind"
                        value={bundleId}
                        onChange={(e) => setBundleId(e.target.value)}
                        className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-mono font-medium"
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
                          className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-mono font-medium"
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Xcode Cloud Workflow ID</label>
                        <input 
                          type="text" 
                          placeholder="e.g. 5d5a2dcd-4933-41c3-bb0d-fdf3421ab791"
                          value={xcodeCloudWorkflowId}
                          onChange={(e) => setXcodeCloudWorkflowId(e.target.value)}
                          className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-mono font-medium"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">App Store Connect API key (.p8 file)</label>
                      <label className="h-24 border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all bg-slate-50/50 hover:bg-slate-50">
                        <input 
                          type="file" 
                          accept=".p8" 
                          className="hidden" 
                          onChange={handleP8Upload}
                        />
                        <span className="text-xs font-extrabold text-slate-700">
                          {p8FileName ? `📎 ${p8FileName}` : '+ Select App Store Connect Key'}
                        </span>
                        <span className="text-[9px] text-slate-400 font-medium mt-1">Accepts standard App Store Connect ES256 key files</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 border border-slate-200 bg-white text-slate-650 font-extrabold px-5 py-3 rounded-2xl text-xs hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={!isCredentialsFormValid()}
                  className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-2xl text-sm transition-all active:scale-95 disabled:opacity-50"
                >
                  <span>Configure build credentials</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Yaml Pipeline Config */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800">YAML Build Configuration</h3>
                <p className="text-xs text-slate-400 font-medium">Review and customize paddock.yml which defines the automation parameters for compilation environments.</p>
              </div>

              <YamlEditor value={yamlConfig} onChange={setYamlConfig} />

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 border border-slate-200 bg-white text-slate-655 font-extrabold px-5 py-3 rounded-2xl text-xs hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-3.5 rounded-2xl text-sm transition-all active:scale-95"
                >
                  <span>Review YAML config</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Step 5: Review and Launch Build */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Compilation Deployment Blueprint</h3>
                <p className="text-xs text-slate-400 font-medium">Review and finalize configurations to initialize the cloud build runner.</p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4 font-semibold text-xs text-slate-500">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 uppercase tracking-wide">Connected Workspace</span>
                    <strong className="text-slate-800 text-sm font-extrabold">{name}</strong>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 uppercase tracking-wide">Target Platform</span>
                    <strong className="text-slate-800 text-sm font-extrabold">{platform === 'android' ? 'Android / Gradle' : 'iOS / Xcode Cloud'}</strong>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 uppercase tracking-wide">GitHub Repository</span>
                    <strong className="text-slate-800 font-mono">{githubRepo}</strong>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-slate-400 uppercase tracking-wide">Compile Branch</span>
                    <strong className="text-slate-800 font-mono">{githubBranch}</strong>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-3 text-xs text-blue-700 text-left">
                <Cpu size={18} className="text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Build Action Notice</span>
                  <span className="block mt-0.5 leading-relaxed">
                    Connecting this project will immediately commit `.github/workflows/paddock-${platform}.yml` pipeline file to SCM and trigger the initial compilation run.
                    Estimated time to complete: **{platform === 'android' ? '8 - 12' : '5 - 10'} minutes**.
                  </span>
                  <span className="block mt-2 font-bold text-slate-500">
                    {platform === 'android' 
                      ? 'ubuntu-latest runner is free for public repositories. Private Action runs utilize regular GitHub developer plan minutes.'
                      : 'Xcode Cloud allocates 25 free build hours/month included under all active Apple developer programs.'
                    }
                  </span>
                </div>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 border border-slate-200 bg-white text-slate-650 font-extrabold px-5 py-3 rounded-2xl text-xs hover:bg-slate-50 active:scale-95 transition-all shadow-sm"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateProject}
                  disabled={loading}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold px-8 py-3.5 rounded-2xl disabled:opacity-50 text-sm transition-all shadow-lg shadow-blue-500/10 active:scale-95"
                >
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving and Triggering Compile...
                    </span>
                  ) : (
                    <>
                      <Sparkles size={14} />
                      <span>Generate & Compile Build</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>

      </main>
    </div>
  );
}
