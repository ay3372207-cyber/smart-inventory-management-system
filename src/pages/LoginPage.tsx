import { Boxes, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const {
    isAuthenticated,
    isLoading,
    isSupabaseConfigured,
    authError,
    signIn,
    enterDemoPreview,
    clearAuthError,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (!isSupabaseConfigured) {
      setLocalError(
        'Supabase environment variables are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Preview Mode below.',
      );
      return;
    }

    if (!email.trim() || !password) {
      setLocalError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const res = await signIn(email.trim(), password);
    setSubmitting(false);

    if (!res.ok && res.error) {
      setLocalError(res.error);
    }
  };

  const activeError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Architectural Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-slate-900 overflow-hidden">
        {!imgFailed ? (
          <img
            src="/src/assets/images/warehouse_logistics_hero_1796803588244.jpg"
            alt="Organized modern warehouse shelving with aluminum inventory bins"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/20"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white max-w-xl">
          <p className="text-xs font-medium tracking-wide text-slate-300 mb-2">
            GLA University
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white text-balance">
            Smart Inventory Management System
          </h1>
          <p className="mt-3 text-sm text-slate-200 leading-relaxed">
            Real-time stock tracking, role-governed product creation, negative-stock protection,
            and complete audit trails connected directly to Supabase.
          </p>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="lg:col-span-6 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-white">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                <Boxes className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-base font-bold text-slate-900">
                  Smart Inventory Management System
                </p>
                <p className="text-xs text-slate-500">GLA University</p>
              </div>
            </div>

            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Sign in to your workspace
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Authenticate with your Supabase account. Permissions are loaded from your profile
              record.
            </p>
          </div>

          {activeError ? (
            <ErrorBanner
              title="Authentication Notice"
              message={activeError}
              onDismiss={() => {
                setLocalError(null);
                clearAuthError();
              }}
            />
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@gla.ac.in"
                  className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 pl-10 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {!isSupabaseConfigured ? (
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900 space-y-1.5">
                <p className="font-semibold">Supabase Not Configured</p>
                <p className="leading-relaxed">
                  Environment variables <span className="font-mono">VITE_SUPABASE_URL</span> and{' '}
                  <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> were not detected. You
                  can explore the interface using clearly labeled sample UI data below.
                </p>
              </div>

              <button
                type="button"
                onClick={enterDemoPreview}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Open UI Preview (Sample Demo Data)
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
