import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Loader2, Package, ShieldCheck, Truck, User } from 'lucide-react';
import api, { formatApiError } from '../services/api';
import { ErrorAlert } from '../components/Feedback';

export default function SignupView() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
    telephone: '',
    adresse: '',
    role: 'client' as 'client' | 'livreur',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api.post('/auth/signup', form);
      navigate('/login?registered=1');
    } catch (err: unknown) {
      setError(formatApiError(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors';
  const labelClass = 'block text-sm font-medium text-slate-700';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <div className="hidden lg:flex lg:w-[42%] bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.35),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.15),_transparent_40%)]" />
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
            <h1 className="text-4xl font-semibold tracking-tight leading-tight">
              Join a delivery network built for <span className="text-blue-300">speed and trust.</span>
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Create your account to ship parcels, manage deliveries, and give customers full visibility from dispatch to doorstep.
            </p>
            <div className="space-y-3 pt-2">
              {[
                { icon: User, text: 'Clients can create and track delivery requests' },
                { icon: Truck, text: 'Couriers get clear manifests and status workflows' },
                { icon: ShieldCheck, text: 'Proof of delivery captured on every completed drop' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.text} className="flex items-start gap-3 text-sm text-slate-200">
                    <div className="mt-0.5 w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5 text-blue-300" strokeWidth={1.75} />
                    </div>
                    <span className="leading-relaxed">{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500">Trusted operations start with a clear system.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Package className="w-4.5 h-4.5 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-slate-900">TawsilTech</p>
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Delivery OS</p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-2">Get started</p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Create your account</h2>
              <p className="text-sm text-slate-500 mt-1.5">Choose your role and set up your workspace in minutes.</p>
            </div>

            <ErrorAlert message={error} onDismiss={() => setError('')} />

            <div className="space-y-1.5">
              <label className={labelClass}>Account type</label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: 'client', label: 'Client', desc: 'Ship & track', icon: Building2 },
                  { value: 'livreur', label: 'Livreur', desc: 'Deliver parcels', icon: Truck },
                ] as const).map((opt) => {
                  const Icon = opt.icon;
                  const active = form.role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm({ ...form, role: opt.value })}
                      className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-blue-300 bg-blue-50 ring-1 ring-blue-200'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mt-0.5 ${active ? 'text-blue-600' : 'text-slate-400'}`} strokeWidth={1.75} />
                      <span>
                        <span className={`block text-sm font-medium ${active ? 'text-blue-900' : 'text-slate-800'}`}>{opt.label}</span>
                        <span className="block text-[11px] text-slate-500">{opt.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={form.role === 'client' ? 'grid grid-cols-2 gap-3' : 'space-y-1.5'}>
              <div className="space-y-1.5">
                <label className={labelClass}>{form.role === 'client' ? 'Last name' : 'Full name'}</label>
                <input
                  type="text"
                  required
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                  placeholder={form.role === 'client' ? 'Lebrini' : 'Karim Benali'}
                  className={inputClass}
                />
              </div>

              {form.role === 'client' && (
                <div className="space-y-1.5">
                  <label className={labelClass}>First name</label>
                  <input
                    type="text"
                    required
                    value={form.prenom}
                    onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                    placeholder="Amine"
                    className={inputClass}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>Email address</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>Password</label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className={inputClass}
              />
            </div>

            {form.role === 'client' && (
              <>
                <div className="space-y-1.5">
                  <label className={labelClass}>Phone number</label>
                  <input
                    type="tel"
                    required
                    value={form.telephone}
                    onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                    placeholder="+212 6 12 34 56 78"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={labelClass}>Address</label>
                  <input
                    type="text"
                    required
                    value={form.adresse}
                    onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                    placeholder="Safi, Morocco"
                    className={inputClass}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-blue-700 disabled:opacity-60 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:ring-offset-1"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </>
              )}
            </button>

            <p className="text-sm text-slate-500 text-center pt-1">
              Already have an account?{' '}
              <Link to="/login" className="text-blue-600 font-medium hover:text-blue-700 hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
