import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Layers } from 'lucide-react';

export default function Home() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading) {
      if (user) {
        navigate('/workspace', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-6 text-slate-100">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-2xl animate-pulse" />
        <div className="bg-gradient-to-tr from-blue-500 to-indigo-600 p-4 rounded-2xl text-white shadow-xl shadow-blue-500/20 z-10">
          <Layers size={40} className="stroke-[2.5]" />
        </div>
      </div>
      <div className="text-center space-y-2 z-10">
        <h1 className="text-2xl font-extrabold tracking-tight">Paddock</h1>
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse">Initializing Portal...</p>
      </div>
    </div>
  );
}
