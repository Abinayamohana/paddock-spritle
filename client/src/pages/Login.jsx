import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { motion } from 'framer-motion';
import { Layers, Terminal, ArrowRight, Cpu, Shield, Zap, GitBranch } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans">
      
      {/* Background Decorative Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
      
      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-60 pointer-events-none" />

      {/* Header */}
      <header className="max-w-7xl w-full mx-auto px-6 py-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-2.5">
          <div className="bg-gradient-to-tr from-blue-500 to-indigo-600 p-2 rounded-xl text-white shadow-md shadow-blue-500/20">
            <Layers size={22} className="stroke-[2.5]" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight text-white font-sans">
              Paddock
            </span>
            <span className="block text-[9px] text-blue-400 font-bold uppercase tracking-wider -mt-1">
              iOS & Android Cloud Build
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <Shield size={14} className="text-emerald-500" />
          <span>AES-256 Key Vaulted</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-6 py-12 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center z-10 flex-1">
        
        {/* Left Side: Brand Pitch */}
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-6 space-y-8 text-left"
        >
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold px-3 py-1.5 rounded-full">
            <Cpu size={12} className="animate-pulse" />
            <span>Serverless Mobile Compilation Engine</span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Trigger native iOS & Android builds <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">without local complexity</span>
          </h1>

          <p className="text-slate-400 text-base md:text-lg max-w-xl leading-relaxed">
            Paddock securely automates both native iOS builds using Xcode Cloud and Android builds via GitHub Actions. Connect your repository, provide your signing credentials, and compile multiplatform production builds directly from your browser.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <button
              onClick={login}
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold px-8 py-4 rounded-2xl shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all text-sm group"
            >
              <span>Connect with GitHub</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Key Advantages Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6">
            <div className="flex gap-3">
              <div className="bg-slate-800 p-2.5 h-10 w-10 rounded-xl flex items-center justify-center text-blue-400">
                <Zap size={18} />
              </div>
              <div>
                <h4 className="font-bold text-slate-200 text-sm">Multiplatform Cloud Runners</h4>
                <p className="text-xs text-slate-400 mt-1">Deploy iOS compilations on dedicated Apple Silicon and run Android Gradle builds on fast cloud servers.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="bg-slate-800 p-2.5 h-10 w-10 rounded-xl flex items-center justify-center text-blue-400">
                <Shield size={18} />
              </div>
              <div>
                <h4 className="font-bold text-slate-200 text-sm">Secure AES Key Vault</h4>
                <p className="text-xs text-slate-400 mt-1">App Store Connect .p8 credentials and Android Keystores are fully encrypted via AES-256.</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Side: Interactive Simulation Terminal Console */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="lg:col-span-6 w-full max-w-xl mx-auto"
        >
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-3xl overflow-hidden shadow-2xl flex flex-col min-h-[400px] text-left relative">
            
            {/* Terminal Header */}
            <div className="bg-slate-900 px-6 py-4 flex items-center justify-between border-b border-slate-950">
              <div className="flex items-center gap-2">
                <Terminal size={15} className="text-blue-500" />
                <span className="font-mono text-xs font-bold text-slate-400">paddock-build-agent.sh</span>
              </div>
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
              </div>
            </div>

            {/* Terminal Body */}
            <div className="p-6 font-mono text-xs space-y-3 text-slate-300 flex-1">
              <p className="text-slate-500"># Triggering multiplatform build dispatcher...</p>
              <div className="flex items-start gap-2">
                <span className="text-blue-400">→</span>
                <span>Analyzing workspace repository...</span>
              </div>
              <div className="flex items-start gap-2 text-indigo-400">
                <span>[config]</span>
                <span>Detected iOS (Xcode Cloud) & Android (Gradle) platforms.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400">→</span>
                <span>Generating ES256 credentials signature & loading keystores...</span>
              </div>
              <div className="flex items-start gap-2 text-indigo-400">
                <span>[crypt]</span>
                <span>Successfully decrypted and verified certificates in memory.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400">→</span>
                <span>Triggering cloud compilation pipelines...</span>
              </div>
              <div className="flex items-start gap-2 text-emerald-400">
                <span>[build]</span>
                <span>✓ Successfully launched iOS (Xcode Cloud) and Android (GitHub Actions) runs!</span>
              </div>
              <p className="text-slate-500"># Webhook listener waiting for compilation callback...</p>
              <div className="flex items-center gap-1.5 text-blue-400 animate-pulse">
                <span className="w-2 h-2 bg-blue-500 rounded-full" />
                <span>Streaming live build output...</span>
              </div>
            </div>

            {/* Glassmorphism Floating Overlay */}
            <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[2px] flex items-center justify-center p-6">
              <div className="bg-slate-900/90 border border-slate-800/80 p-6 rounded-2xl shadow-xl max-w-xs text-center space-y-4">
                <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full flex items-center justify-center mx-auto">
                  <Layers size={22} className="stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-100 text-sm">Paddock Build Portal</h3>
                  <p className="text-xs text-slate-400 mt-1">Connect your developer account and automate your compilation pipeline.</p>
                </div>
                <button
                  onClick={login}
                  className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs active:scale-[0.98] transition-all"
                >
                  Enter Cockpit
                </button>
              </div>
            </div>

          </div>
        </motion.div>

      </main>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-slate-800/50 max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 z-10">
        <p>© 2026 Paddock Mobile Build Engine. All rights reserved.</p>
        <div className="flex gap-5 mt-4 sm:mt-0 font-medium">
          <a href="#" className="hover:text-slate-200 transition-colors">Documentation</a>
          <a href="#" className="hover:text-slate-200 transition-colors">Security Details</a>
          <a href="#" className="hover:text-slate-200 transition-colors">Apple Guidelines</a>
        </div>
      </footer>

    </div>
  );
}