import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Layers, LogOut, Cpu, Settings, ExternalLink, Menu, X, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-3.5 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand logo */}
        <Link to="/dashboard" className="flex items-center gap-2.5 group">
          <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-2 rounded-xl text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
            <Layers size={20} className="stroke-[2.5]" />
          </div>
          <div className="text-left">
            <span className="font-extrabold text-xl tracking-tight text-slate-800 font-sans">
              Paddock
            </span>
            <span className="block text-[10px] text-blue-600 font-bold uppercase tracking-wider -mt-1">
              iOS Cloud Build
            </span>
          </div>
        </Link>

        {/* User profile dropdown and status */}
        <div className="flex items-center gap-5">
          
          {/* Environment status indicator */}
          <div className="hidden sm:flex items-center gap-1.5 bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full shadow-inner animate-pulse">
            <Cpu size={12} className="text-blue-500 animate-spin" style={{ animationDuration: '6s' }} />
            <span>Apple Cloud Fleet connected</span>
          </div>

          {user && (
            <div className="relative">
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 p-1 px-2.5 hover:bg-slate-50 border border-slate-200 rounded-2xl transition-all outline-none"
              >
                {user.avatar ? (
                  <img 
                    src={user.avatar} 
                    alt={user.username} 
                    className="w-7 h-7 rounded-full border border-slate-200 shadow-inner"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500">
                    <User size={14} />
                  </div>
                )}
                <span className="text-xs font-bold text-slate-700 hidden sm:inline">{user.username}</span>
              </button>

              {dropdownOpen && (
                <>
                  <div 
                    onClick={() => setDropdownOpen(false)}
                    className="fixed inset-0 z-30" 
                  />
                  <div className="absolute right-0 mt-2.5 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-40 text-left py-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2 border-b border-slate-100 mb-1">
                      <span className="block text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Authenticated as</span>
                      <span className="block text-xs font-bold text-slate-700 truncate">{user.username}</span>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Layers size={14} />
                      <span>Workspaces</span>
                    </Link>

                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50/50 flex items-center gap-2 border-t border-slate-100 mt-1"
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

        </div>

      </div>
    </nav>
  );
}