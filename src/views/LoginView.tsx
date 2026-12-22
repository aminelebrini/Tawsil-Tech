import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2, MapPin, Package, PackageSearch, ShieldCheck, Truck } from 'lucide-react';
import api, { formatApiError, getRoleHomeRoute, setAuthSession } from '../services/api';
import type { AuthUser } from '../types';
import { ErrorAlert } from '../components/Feedback';

export default function LoginView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const justRegistered = searchParams.get('registered') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post<{ access_token: string; user: AuthUser }>('/auth/login', {
        email,
        password,
      });
      const { access_token, user } = res.data;
      setAuthSession(access_token, user);
      navigate(getRoleHomeRoute(user.role), { replace: true });
    } catch (err: unknown) {
      setError(formatApiError(err, 'Invalid credentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <div className="hidden lg:flex lg:w-[46%] bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(59,130,246,0.35),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.18),_transparent_40%)]" />
        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/30">
              <Package className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight">TawsilTech</p>
              <p className="text-xs text-slate-400 font-mono uppercase tracking-widest">Smart Delivery Management</p>
            </div>
          </div>

          <div className="max-w-md space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Real-time parcel visibility
            </p>
            <h1 className="text-4xl xl:text-5xl font-semibold tracking-tight leading-tight">
              Deliver with confidence. <span className="text-blue-300">Track every mile.</span>
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              A modern logistics workspace for dispatchers, couriers, and clients. Monitor parcels, assign drivers, and keep customers informed from pickup to proof of delivery.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { icon: Truck, label: 'Smart dispatch', desc: 'Zone-matched courier assignment' },
                { icon: MapPin, label: 'Live tracking', desc: 'Clear status at every step' },
                { icon: ShieldCheck, label: 'Proof of delivery', desc: 'Captured on completion' },
                { icon: PackageSearch, label: 'Public tracking', desc: 'Shareable tracking numbers' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <Icon className="w-4 h-4 text-blue-300 mb-2" strokeWidth={1.75} />
                    <p className="text-sm font-medium text-white">{item.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500">© 2026 TawsilTech. Built for reliable delivery operations.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Package className="w-4.5 h-4.5 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-slate-900">TawsilTech</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Delivery OS</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-2">Welcome back</p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in to your workspace</h2>
              <p className="text-sm text-slate-500 mt-1.5">Manage shipments, dispatch couriers, and track deliveries.</p>
            </div>

            {justRegistered && !error && (
              <div className="mb-4 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Account created. Sign in with your credentials.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <ErrorAlert message={error} onDismiss={() => setError('')} />

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Email address</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-60 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:ring-offset-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </>
                )}
              </button>
            </form>

            <p className="text-sm text-slate-500 text-center mt-6">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-blue-600 font-medium hover:text-blue-700 hover:underline">
                Create one
              </Link>
            </p>
          </div>

          <Link
            to="/suivi"
            className="flex items-center justify-between px-4 py-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
          >
            <span className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <PackageSearch className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span>
                <span className="block font-medium text-slate-900">Track a parcel</span>
                <span className="block text-xs text-slate-500">Look up by <span className="font-mono">numero_suivi</span></span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </div>
  );
}
