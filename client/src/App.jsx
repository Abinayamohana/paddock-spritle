import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Public Pages
import Login from './pages/Login';
import Home from './pages/Home'; // Splash screen

// Protected Pages
import Dashboard from './pages/Dashboard';
import AndroidBuild from './pages/AndroidBuild';
import ProjectDetail from './pages/ProjectDetail';
import Settings from './pages/Settings';
import BuildDetail from './pages/BuildDetail';

// Hooks
import { useAuth } from './hooks/useAuth';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center space-y-4 text-slate-100">
        <div className="w-8 h-8 border-4 border-slate-800 border-t-blue-500 rounded-full animate-spin" />
        <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Verifying Session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Login />} />
      <Route path="/home" element={<Home />} />

      {/* Protected routes matching existing page component links */}
      <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/projects/new" element={<PrivateRoute><AndroidBuild /></PrivateRoute>} />
      <Route path="/projects/:id" element={<PrivateRoute><ProjectDetail /></PrivateRoute>} />
      <Route path="/projects/:id/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
      <Route path="/builds/:id" element={<PrivateRoute><BuildDetail /></PrivateRoute>} />

      {/* Compatibility fallback aliases */}
      <Route path="/workspace" element={<Navigate to="/dashboard" replace />} />
      <Route path="/workspace/builds/new" element={<Navigate to="/projects/new" replace />} />
      <Route path="/workspace/projects/:id" element={<RouteRedirect pattern="/projects/:id" />} />
      <Route path="/workspace/projects/:id/settings" element={<RouteRedirect pattern="/projects/:id/settings" />} />
      <Route path="/workspace/builds/:id" element={<RouteRedirect pattern="/builds/:id" />} />

      {/* Default catch-all */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

// Simple helper to parse params and redirect compatibility urls
import { useParams } from 'react-router-dom';
function RouteRedirect({ pattern }) {
  const params = useParams();
  let target = pattern;
  Object.keys(params).forEach(key => {
    target = target.replace(`:${key}`, params[key]);
  });
  return <Navigate to={target} replace />;
}