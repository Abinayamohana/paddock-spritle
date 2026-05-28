import React, { useState } from 'react';
import { Shield, Key, FileJson, Layers, Clipboard, AlertCircle } from 'lucide-react';

export default function AndroidCredentials({ 
  keystoreFile, setKeystoreFile,
  keystoreFileName, setKeystoreFileName,
  keystoreFileData, setKeystoreFileData,
  alias, setAlias,
  keyPassword, setKeyPassword,
  storePassword, setStorePassword,
  firebaseAppId, setFirebaseAppId,
  firebaseJson, setFirebaseJson,
  firebaseJsonName, setFirebaseJsonName,
  testerGroups, setTesterGroups,
  releaseNotes, setReleaseNotes
}) {
  const [keystoreError, setKeystoreError] = useState(null);
  const [firebaseError, setFirebaseError] = useState(null);

  // Read keystore file to base64
  const handleKeystoreUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.jks') && !file.name.endsWith('.keystore')) {
      setKeystoreError('Invalid format. Keystore must be .jks or .keystore');
      return;
    }

    setKeystoreError(null);
    setKeystoreFile(file);
    setKeystoreFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      const base64 = dataUrl.split(',')[1]; // Extract base64 part
      setKeystoreFileData(base64);
    };
    reader.readAsDataURL(file);
  };

  // Read Firebase Service Account JSON as text
  const handleFirebaseJsonUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      setFirebaseError('Credentials must be a valid .json file.');
      return;
    }

    setFirebaseError(null);
    setFirebaseJsonName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      try {
        // Validate JSON
        JSON.parse(text);
        setFirebaseJson(text);
      } catch (err) {
        setFirebaseError('Malformed JSON credentials.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8 text-left">
      
      {/* Keystore Signing Credentials */}
      <div className="border border-slate-200 bg-white rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Key size={18} className="stroke-[2.5]" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-sm">Android Code Signing Keystore</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Upload your release keystore to sign APK / AAB compilation runs.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Upload Keystore File (.jks / .keystore)</label>
            <label className="h-24 border-2 border-dashed border-slate-200 hover:border-blue-500 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all bg-slate-50/50 hover:bg-slate-50">
              <input 
                type="file" 
                accept=".jks,.keystore" 
                className="hidden" 
                onChange={handleKeystoreUpload}
              />
              <span className="text-xs font-extrabold text-slate-700">
                {keystoreFileName ? `📎 ${keystoreFileName}` : '+ Select Keystore File'}
              </span>
              <span className="text-[9px] text-slate-400 font-medium mt-1">Accepts standard Java keystore certificates</span>
            </label>
            {keystoreError && (
              <span className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                <AlertCircle size={12} />
                {keystoreError}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Key Alias</label>
              <input 
                type="text" 
                placeholder="e.g. my-app-key"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium font-mono"
              />
            </div>
            
            <div className="flex flex-col gap-2">
              <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Key Password</label>
              <input 
                type="password" 
                placeholder="••••••••"
                value={keyPassword}
                onChange={(e) => setKeyPassword(e.target.value)}
                className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium font-mono"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Store Password</label>
              <input 
                type="password" 
                placeholder="••••••••"
                value={storePassword}
                onChange={(e) => setStorePassword(e.target.value)}
                className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Firebase Distribution Settings */}
      <div className="border border-slate-200 bg-white rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Shield size={18} className="stroke-[2.5]" />
          </div>
          <div>
            <h4 className="font-extrabold text-slate-800 text-sm">Firebase App Distribution (OTA Release)</h4>
            <p className="text-[10px] text-slate-400 font-semibold">Integrate Firebase App credentials to automate direct delivery to beta testers.</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Firebase App ID</label>
              <input 
                type="text" 
                placeholder="e.g. 1:123456789:android:abc123"
                value={firebaseAppId}
                onChange={(e) => setFirebaseAppId(e.target.value)}
                className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium font-mono"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Tester Groups (comma-separated)</label>
              <input 
                type="text" 
                placeholder="e.g. qa-team, beta-testers"
                value={testerGroups}
                onChange={(e) => setTesterGroups(e.target.value)}
                className="h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Firebase Service Account JSON Credentials</label>
            <label className="h-24 border-2 border-dashed border-slate-200 hover:border-orange-500 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all bg-slate-50/50 hover:bg-slate-50">
              <input 
                type="file" 
                accept=".json" 
                className="hidden" 
                onChange={handleFirebaseJsonUpload}
              />
              <span className="text-xs font-extrabold text-slate-700">
                {firebaseJsonName ? `📎 ${firebaseJsonName}` : '+ Select Service Account JSON'}
              </span>
              <span className="text-[9px] text-slate-400 font-medium mt-1">Generated from Google Cloud / Firebase console credentials panel</span>
            </label>
            {firebaseError && (
              <span className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                <AlertCircle size={12} />
                {firebaseError}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Build Release Notes (optional)</label>
            <textarea 
              rows={2}
              placeholder="Provide context regarding changes, features or improvements in this release..."
              value={releaseNotes}
              onChange={(e) => setReleaseNotes(e.target.value)}
              className="px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-700 font-medium resize-none"
            />
          </div>
        </div>
      </div>

    </div>
  );
}
