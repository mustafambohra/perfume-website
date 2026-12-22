'use client';

import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

const ADMIN_SESSION_KEY = 'almubaraka_admin_authenticated';
const EXPECTED_USERNAME = 'almubaraka';
const EXPECTED_PASSWORD = 'kusxqcR8@';

interface AdminAuthGateProps {
  children: React.ReactNode;
  onCancel?: () => void;
}

export function AdminAuthGate({ children, onCancel }: AdminAuthGateProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true') {
        setIsAuthenticated(true);
      }
    } catch {
      // Ignore sessionStorage errors
    } finally {
      setIsCheckingSession(false);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (username.trim() === EXPECTED_USERNAME && password === EXPECTED_PASSWORD) {
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      } catch {
        // Ignore sessionStorage errors
      }
      setIsAuthenticated(true);
      return;
    }

    setError('Invalid username or password.');
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="text-sm tracking-widest uppercase text-neutral-500">
          Verifying access...
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-neutral-50/50">
      <div className="w-full max-w-md bg-white border border-neutral-200 shadow-sm p-8 sm:p-10">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-neutral-900 text-white flex items-center justify-center mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-serif tracking-wide text-neutral-900">
            Admin Access
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Enter your credentials to view the admin panel.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs uppercase tracking-widest text-neutral-600 mb-2"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full px-3.5 py-2.5 border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs uppercase tracking-widest text-neutral-600 mb-2"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 pr-10 border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-neutral-900 text-white py-3 text-xs uppercase tracking-widest hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full text-xs uppercase tracking-widest text-neutral-500 hover:text-neutral-900 py-2 transition-colors cursor-pointer"
            >
              Return to Store
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
