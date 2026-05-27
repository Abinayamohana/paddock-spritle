import React, { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, Upload, FileText, CheckCircle2, Lock, Key } from 'lucide-react';
import { assetAPI } from '../services/api';

export default function CertUpload({ projectId, onUploadSuccess }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  // Fetch current asset metadata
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

  const p8KeyAsset = assets.find(a => a.type === 'p8_key');

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.p8')) {
      setMessage({ type: 'error', text: 'Invalid file format. Please upload a valid App Store Connect .p8 private key file.' });
      return;
    }

    setLoading(true);
    setMessage(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const fileContent = event.target.result;
        // Strip out the base64 prefix and extract key payload
        const base64Data = btoa(fileContent);
        
        await assetAPI.uploadAppStoreKey(projectId, file.name, base64Data);
        setMessage({ type: 'success', text: 'App Store Connect API key uploaded and securely vaulted!' });
        fetchAssets();
        if (onUploadSuccess) onUploadSuccess();
      } catch (err) {
        console.error('API key upload failure:', err);
        setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to upload and vault key file.' });
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setMessage({ type: 'error', text: 'Error reading file.' });
      setLoading(false);
    };

    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Key size={18} className="text-blue-500" />
          <span>App Store Connect API Key Vault</span>
        </h3>
        <p className="text-xs text-slate-400 font-medium">Provide Apple API credentials to sign compilation releases and trigger builds on Apple's servers.</p>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-2.5 ${
          message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'
        }`}>
          {message.type === 'success' ? <ShieldCheck size={16} className="text-emerald-500 shrink-0" /> : <ShieldAlert size={16} className="text-rose-500 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Security Status Indicator */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Upload Box */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Upload .p8 private key</span>
            <p className="text-xs text-slate-400 leading-normal font-medium">Drag-and-drop or select your key file (e.g. AuthKey_XXXXXX.p8) generated from App Store Connect.</p>
          </div>

          <div className="mt-4">
            <label className={`w-full py-4 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-slate-100/50 ${
              loading ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed' : 'border-slate-200 hover:border-slate-300'
            }`}>
              <input
                type="file"
                accept=".p8"
                onChange={handleUpload}
                disabled={loading}
                className="hidden"
              />
              {loading ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-5 h-5 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                  <span className="text-[10px] font-bold text-slate-400">Vaulting Key...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload size={18} className="text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Select .p8 Key</span>
                </div>
              )}
            </label>
          </div>
        </div>

        {/* Vault Status card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Lock size={120} className="text-slate-900" />
          </div>

          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Credential Vault Status</span>
            
            {p8KeyAsset ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-600 font-extrabold text-sm">
                  <ShieldCheck size={16} />
                  <span>Securely Encrypted</span>
                </div>
                
                <div className="space-y-1.5 text-xs text-slate-500 font-semibold font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">File Name:</span>
                    <span className="text-slate-700 truncate max-w-[150px]">{p8KeyAsset.fileName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Encryption Method:</span>
                    <span className="text-slate-700">AES-256-CBC</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Linked On:</span>
                    <span className="text-slate-700">{new Date(p8KeyAsset.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-500 font-extrabold text-sm animate-pulse">
                  <ShieldAlert size={16} />
                  <span>No Key Vaulted</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-medium">
                  Upload your private credential key to securely enable iOS code signing during compilation runs.
                </p>
              </div>
            )}
          </div>

          {p8KeyAsset && (
            <div className="mt-4 text-[10px] text-slate-400 font-semibold flex items-center gap-1 bg-slate-50 p-2 border border-slate-100 rounded-lg">
              <Lock size={12} className="text-emerald-500" />
              <span>Paddock decrypts keys strictly in-memory during REST API dispatch.</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}