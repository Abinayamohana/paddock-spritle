import React, { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, Upload, Lock, Key, Smartphone, Info } from 'lucide-react';
import { assetAPI } from '../services/api';

export default function AndroidCertUpload({ projectId, onUploadSuccess }) {
  const [assets, setAssets] = useState([]);
  const [loadingKeystore, setLoadingKeystore] = useState(false);
  const [loadingFirebase, setLoadingFirebase] = useState(false);
  const [message, setMessage] = useState(null);

  // Form states for keystore
  const [alias, setAlias] = useState('');
  const [storePassword, setStorePassword] = useState('');
  const [keyPassword, setKeyPassword] = useState('');
  const [keystoreFileName, setKeystoreFileName] = useState('');
  const [keystoreFileData, setKeystoreFileData] = useState('');

  // Form states for firebase
  const [firebaseFileName, setFirebaseFileName] = useState('');
  const [firebaseFileData, setFirebaseFileData] = useState('');

  // Fetch asset metadata on load
  const fetchAssets = async () => {
    try {
      const data = await assetAPI.getMetadata(projectId);
      setAssets(data || []);
    } catch (err) {
      console.error('Failed to load assets metadata:', err);
    }
  };

  useEffect(() => {
    if (projectId) fetchAssets();
  }, [projectId]);

  const keystoreAsset = assets.find(a => a.type === 'keystore');
  const firebaseAsset = assets.find(a => a.type === 'firebase_service_account');

  // Handle Keystore File selection
  const handleKeystoreFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setKeystoreFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const arrayBuffer = event.target.result;
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      setKeystoreFileData(base64);
    };
    reader.readAsArrayBuffer(file);
  };

  // Upload Keystore credentials
  const handleUploadKeystore = async (e) => {
    e.preventDefault();
    if (!keystoreFileData || !alias || !storePassword || !keyPassword) {
      setMessage({ type: 'error', text: 'Please fill in all keystore fields and upload a keystore file.' });
      return;
    }

    setLoadingKeystore(true);
    setMessage(null);

    try {
      await assetAPI.uploadKeystore(
        projectId,
        keystoreFileName || 'release.keystore',
        keystoreFileData,
        alias,
        storePassword,
        keyPassword
      );
      setMessage({ type: 'success', text: 'Android release Keystore uploaded and securely vaulted!' });
      fetchAssets();
      if (onUploadSuccess) onUploadSuccess();
      // Clear local inputs
      setKeystoreFileName('');
      setKeystoreFileData('');
      setAlias('');
      setStorePassword('');
      setKeyPassword('');
    } catch (err) {
      console.error('Keystore upload failure:', err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to upload keystore credentials.' });
    } finally {
      setLoadingKeystore(false);
    }
  };

  // Handle Firebase Service Account JSON selection
  const handleFirebaseFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFirebaseFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      setFirebaseFileData(event.target.result);
    };
    reader.readAsText(file);
  };

  // Upload Firebase Service Account JSON
  const handleUploadFirebase = async (e) => {
    e.preventDefault();
    if (!firebaseFileData) {
      setMessage({ type: 'error', text: 'Please select a valid Firebase Service Account JSON file.' });
      return;
    }

    setLoadingFirebase(true);
    setMessage(null);

    try {
      await assetAPI.uploadFirebaseServiceAccount(
        projectId,
        firebaseFileName || 'firebase-service-account.json',
        firebaseFileData
      );
      setMessage({ type: 'success', text: 'Firebase Service Account JSON uploaded and securely vaulted!' });
      fetchAssets();
      if (onUploadSuccess) onUploadSuccess();
      setFirebaseFileName('');
      setFirebaseFileData('');
    } catch (err) {
      console.error('Firebase Service Account upload failure:', err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to upload Firebase credentials.' });
    } finally {
      setLoadingFirebase(false);
    }
  };

  // Auto-Pull Firebase Service Account JSON from GitHub
  const handleAutoPullFirebase = async (e) => {
    e.preventDefault();
    setLoadingFirebase(true);
    setMessage(null);

    try {
      const data = await assetAPI.pullFirebaseFromGithub(projectId);
      setMessage({ type: 'success', text: data.message || 'Firebase Service Account JSON pulled from GitHub and securely vaulted!' });
      fetchAssets();
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      console.error('Firebase Service Account auto-pull failure:', err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to pull Firebase credentials from GitHub. Please make sure the file is committed to your repository.' });
    } finally {
      setLoadingFirebase(false);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Key size={18} className="text-blue-500" />
          <span>Android Credentials Vault</span>
        </h3>
        <p className="text-xs text-slate-400 font-medium">Provide code signing keystores and Firebase service credentials to compile and distribute Android APK/AAB packages.</p>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-2.5 ${
          message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-750'
        }`}>
          {message.type === 'success' ? <ShieldCheck size={16} className="text-emerald-500 shrink-0" /> : <ShieldAlert size={16} className="text-rose-500 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Keystore upload form */}
        <form onSubmit={handleUploadKeystore} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <span className="text-xs font-extrabold text-slate-550 uppercase tracking-wider block">1. Vault Android Release Keystore</span>
            
            <label className={`w-full py-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-slate-100/50 ${
              loadingKeystore ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed' : 'border-slate-200 hover:border-slate-300'
            }`}>
              <input
                type="file"
                accept=".keystore,.jks"
                onChange={handleKeystoreFileChange}
                disabled={loadingKeystore}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-1.5 text-center px-4">
                <Upload size={16} className="text-slate-400" />
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  {keystoreFileName ? `📎 ${keystoreFileName}` : 'Select Keystore File'}
                </span>
                <span className="text-[8px] text-slate-400 font-medium">Accepts standard .keystore / .jks files</span>
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase">Key Alias</label>
                <input
                  type="text"
                  placeholder="e.g. upload"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  className="h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none text-slate-700"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase">Keystore Pass</label>
                <input
                  type="password"
                  value={storePassword}
                  onChange={(e) => setStorePassword(e.target.value)}
                  className="h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none text-slate-700"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase">Key Pass</label>
                <input
                  type="password"
                  value={keyPassword}
                  onChange={(e) => setKeyPassword(e.target.value)}
                  className="h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none text-slate-700"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loadingKeystore}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl active:scale-[0.98] transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-1.5"
          >
            {loadingKeystore ? 'Uploading Keystore...' : 'Upload & Vault Keystore'}
          </button>
        </form>

        {/* Firebase Service Account Upload form */}
        <form onSubmit={handleUploadFirebase} className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <span className="text-xs font-extrabold text-slate-550 uppercase tracking-wider block">2. Vault Firebase Service Account JSON</span>
            
            <label className={`w-full py-8 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-slate-100/50 ${
              loadingFirebase ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed' : 'border-slate-200 hover:border-slate-300'
            }`}>
              <input
                type="file"
                accept=".json"
                onChange={handleFirebaseFileChange}
                disabled={loadingFirebase}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-1.5 text-center px-4">
                <Smartphone size={16} className="text-slate-400" />
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                  {firebaseFileName ? `📎 ${firebaseFileName}` : 'Select Firebase Service Account JSON'}
                </span>
                <span className="text-[8px] text-slate-400 font-medium">Accepts Firebase Private Key JSON files</span>
              </div>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <button
              type="button"
              onClick={handleAutoPullFirebase}
              disabled={loadingFirebase}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
            >
              {loadingFirebase ? 'Pulling from GitHub...' : 'Auto-Pull from GitHub'}
            </button>
            <button
              type="submit"
              disabled={loadingFirebase || !firebaseFileData}
              className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              Upload Manual JSON
            </button>
          </div>
        </form>

      </div>

      {/* Vault Status cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Keystore Vault status card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Lock size={120} className="text-slate-900" />
          </div>

          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Keystore Vault Status</span>
            {keystoreAsset ? (
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-xs">
                  <ShieldCheck size={14} />
                  <span>Securely Encrypted in Vault</span>
                </div>
                <div className="space-y-1 text-xs text-slate-500 font-semibold font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-450">File Name:</span>
                    <span className="text-slate-700 truncate max-w-[150px]">{keystoreAsset.fileName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Encrypted With:</span>
                    <span className="text-slate-700">AES-256-CBC</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-500 font-extrabold text-xs animate-pulse">
                  <ShieldAlert size={14} />
                  <span>No Keystore Loaded</span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                  Upload an Android Keystore bundle to securely authorize build sign processes.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Firebase Vault status card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Lock size={120} className="text-slate-900" />
          </div>

          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Firebase Distribution Vault</span>
            {firebaseAsset ? (
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-xs">
                  <ShieldCheck size={14} />
                  <span>Securely Encrypted in Vault</span>
                </div>
                <div className="space-y-1 text-xs text-slate-500 font-semibold font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-450">JSON Name:</span>
                    <span className="text-slate-700 truncate max-w-[150px]">{firebaseAsset.fileName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-450">Distributor Status:</span>
                    <span className="text-slate-700">Active</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-500 font-extrabold text-xs animate-pulse">
                  <ShieldAlert size={14} />
                  <span>No Service Account Loaded</span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                  Provide a Google service account key file to distribute builds to Firebase App Distribution.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="text-[10px] text-slate-400 font-semibold flex items-center gap-1.5 bg-slate-50 p-3.5 border border-slate-150 rounded-xl">
        <Info size={14} className="text-blue-500 shrink-0" />
        <span>Keys are fully encrypted inside your vault. We decrypt key payloads in memory only during secure runner pipeline operations.</span>
      </div>
    </div>
  );
}
