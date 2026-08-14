import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Lock,
  UserRound,
  Eye,
  EyeOff,
  ShieldCheck,
  IdCard,
} from 'lucide-react';
import { login, register } from '../../api/authApi';

export default function LoginView({ onLogin }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!employeeId.trim() || !password.trim() || (mode === 'signup' && !name.trim())) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const result = await login(employeeId.trim(), password);
        onLogin(result.user, result.token);
      } else {
        await register(employeeId.trim(), name.trim(), password);
        // Account created — send them to Sign In rather than logging them
        // in automatically, so they confirm their credentials work.
        setMode('signin');
        setPassword('');
        setName('');
        setSuccess('Account created. Please sign in with your new employee ID and password.');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-stretch justify-stretch p-0">
      <div className="w-full min-h-screen bg-white border-0 rounded-none shadow-none overflow-hidden">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] min-h-screen h-screen">
          {/* Brand panel */}
          <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-12 text-white flex-col justify-between">
            <div className="absolute -right-28 -top-28 w-80 h-80 rounded-full bg-white/10" />
            <div className="absolute -left-20 bottom-12 w-56 h-56 rounded-full bg-indigo-400/20" />

            <div className="relative">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur-sm">
                  <Activity className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="font-extrabold text-2xl tracking-tight">
                    Provider <span className="text-blue-100">Network</span>
                  </h1>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-blue-100/90">
                    Provider Network Optimizer
                  </p>
                </div>
              </div>
            </div>

            <div className="relative max-w-md">
              <p className="text-sm font-semibold text-blue-100 uppercase tracking-wider mb-4">
                Network intelligence
              </p>
              <h2 className="text-4xl font-bold leading-tight tracking-tight">
                Make better provider network decisions.
              </h2>
              <p className="mt-5 text-blue-100 leading-7">
                Monitor access, quality, cost, coverage gaps, and recommendations
                from one focused workspace.
              </p>
            </div>

            <div className="relative flex items-center gap-2 text-xs text-blue-100">
              <ShieldCheck className="w-4 h-4" />
              <span>Secure workspace • Network operations</span>
            </div>
          </div>

          {/* Login form */}
          <div className="p-8 sm:p-10 flex items-center justify-center overflow-y-auto h-full">
            <div className="w-full max-w-md mx-auto">
              <div className="lg:hidden flex items-center gap-3 mb-8">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-extrabold text-xl text-slate-900">
                    Provider <span className="text-blue-600">Network</span>
                  </h1>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">
                    Provider Network Optimizer
                  </p>
                </div>
              </div>

              <div className="mb-6 flex items-center gap-2 bg-slate-100 rounded-xl p-1 w-fit">
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setError(''); setSuccess(''); }}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    mode === 'signin' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(''); setSuccess(''); }}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    mode === 'signup' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="mb-6">
                <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
                  {mode === 'signin' ? 'Sign in to your workspace' : 'Create your account'}
                </h2>
                <p className="text-sm text-slate-500 mt-2">
                  {mode === 'signin'
                    ? 'Enter your employee ID and password to continue.'
                    : 'Set up your employee ID and password to get started.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Employee ID</label>
                  <div className="relative">
                    <IdCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      placeholder="EMP001"
                      autoComplete="username"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500"
                    />
                  </div>
                </div>

                {mode === 'signup' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Full name</label>
                    <div className="relative">
                      <UserRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Andrew D"
                        autoComplete="name"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-11 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {success && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
                    {success}
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3.5 shadow-lg shadow-blue-600/20 transition-all hover:-translate-y-0.5"
                >
                  {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
