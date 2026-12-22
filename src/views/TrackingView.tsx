import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Package,
  PackageSearch,
  Search,
  Weight,
} from 'lucide-react';
import api, {
  extractList,
  formatApiError,
  getRoleHomeRoute,
  getStoredToken,
  getStoredUser,
} from '../services/api';
import type { Colis, HistoriqueLivraison } from '../types';
import StatusPill from '../components/StatusPill';
import { EmptyState, ErrorAlert } from '../components/Feedback';
import { formatTimestamp } from '../utils/format';

const TRACK_STEPS = [
  { key: 'cree', label: 'Créé' },
  { key: 'collecte', label: 'Collecté' },
  { key: 'en_stock', label: 'En stock' },
  { key: 'en_transit', label: 'En transit' },
  { key: 'livre', label: 'Livré' },
];

function stepIndexForStatus(status?: string | null): number {
  const s = (status || '').toLowerCase().trim();
  if (s === 'livre') return 4;
  if (s === 'en_transit' || s === 'en_cours_livraison') return 3;
  if (s === 'en_stock') return 2;
  if (s === 'collecte' || s === 'pris_en_charge') return 1;
  if (s === 'cree' || s === 'en_attente') return 0;
  if (s === 'annule' || s === 'retourne') return 0;
  return 0;
}

export default function TrackingView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || searchParams.get('numero_suivi') || '';
  const [query, setQuery] = useState(initialQuery);
  const [parcel, setParcel] = useState<Colis | null>(null);
  const [history, setHistory] = useState<HistoriqueLivraison[]>([]);
  const [loading, setLoading] = useState(Boolean(initialQuery));
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const token = getStoredToken();
  const user = getStoredUser();

  const resolveParcelAndHistory = async (codeRaw: string) => {
    const code = codeRaw.trim();
    let found: Colis | null = null;
    const encoded = encodeURIComponent(code);

    const candidateUrls = [
      `/colis/suivi/${encoded}`,
      `/suivi/${encoded}`,
      `/colis/tracking/${encoded}`,
    ];

    for (const url of candidateUrls) {
      try {
        const res = await api.get<Colis>(url);
        if (res.data && (res.data.numero_suivi || res.data.id)) {
          found = res.data;
          break;
        }
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } }).response?.status;
        if (status !== 404 && status !== 405) {
          throw err;
        }
      }
    }

    if (!found) {
      try {
        const listRes = await api.get('/colis/', { params: { numero_suivi: code } });
        const items = extractList<Colis>(listRes.data);
        found =
          items.find(
            (item) => item.numero_suivi?.toLowerCase() === code.toLowerCase()
          ) || null;
      } catch {
        found = null;
      }
    }

    if (!found) {
      return { found: null, events: [] as HistoriqueLivraison[] };
    }

    if (Array.isArray(found.historique) && found.historique.length > 0) {
      return { found, events: found.historique };
    }

    let fetchedHistory: HistoriqueLivraison[] = [];
    const historyUrls = [
      `/colis/${found.id}/historique`,
      `/historique/colis/${found.id}`,
      `/historique/${found.id}`,
    ];

    for (const hUrl of historyUrls) {
      try {
        const hRes = await api.get(hUrl);
        const list = extractList<HistoriqueLivraison>(hRes.data);
        if (list.length > 0) {
          fetchedHistory = list;
          break;
        }
      } catch {
        fetchedHistory = [];
      }
    }

    const events =
      fetchedHistory.length > 0
        ? fetchedHistory
        : [
            {
              statut: found.statut,
              commentaire: 'Current parcel status',
              preuve_livraison: found.preuve_livraison || undefined,
              date_evenement: found.updated_at || found.created_at || found.date_creation,
            },
          ];

    return { found, events };
  };

  const lookupParcel = async (codeRaw: string) => {
    const code = codeRaw.trim();
    if (!code) return;

    setLoading(true);
    setError('');
    setParcel(null);
    setHistory([]);
    setSearched(true);

    try {
      const { found, events } = await resolveParcelAndHistory(code);
      if (!found) {
        setError(`No parcel found for tracking number "${code}".`);
        return;
      }
      setParcel(found);
      setHistory(events);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to look up tracking number'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialQuery) return;
    let active = true;
    resolveParcelAndHistory(initialQuery)
      .then(({ found, events }) => {
        if (!active) return;
        setSearched(true);
        if (!found) {
          setError(`No parcel found for tracking number "${initialQuery}".`);
          return;
        }
        setParcel(found);
        setHistory(events);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setSearched(true);
        setError(formatApiError(err, 'Unable to look up tracking number'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchParams({ q: trimmed });
    lookupParcel(trimmed);
  };

  const currentStep = stepIndexForStatus(parcel?.statut);
  const isException = parcel?.statut === 'annule' || parcel?.statut === 'retourne';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
              <Package className="w-4.5 h-4.5 text-white" strokeWidth={2} />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-slate-900">TawsilTech</p>
              <p className="text-[11px] text-slate-500">Parcel tracking</p>
            </div>
          </div>

          {token && user ? (
            <Link
              to={getRoleHomeRoute(user.role)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
              <span>Back to workspace</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
            >
              <span>Sign in</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1">
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
            <div className="max-w-2xl mx-auto text-center">
              <p className="inline-flex items-center gap-2 rounded-full bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1 text-xs font-medium mb-4">
                <PackageSearch className="w-3.5 h-3.5" strokeWidth={1.75} />
                Real-time shipment visibility
              </p>
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
                Track your parcel
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-500 leading-relaxed">
                Enter your tracking number to see the latest delivery status, route progress, and proof of delivery.
              </p>

              <form onSubmit={handleSubmit} className="mt-8 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    required
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter tracking number (e.g. TW-2026-0001)"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-300 font-mono text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                  <span>{loading ? 'Tracking...' : 'Track parcel'}</span>
                </button>
              </form>

              <p className="mt-3 text-xs text-slate-400 font-mono">Tip: tracking numbers usually look like TW-XXXX-XXXX</p>
            </div>

            {error && (
              <div className="max-w-2xl mx-auto mt-5">
                <ErrorAlert message={error} onDismiss={() => setError('')} />
              </div>
            )}
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          {loading && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6 animate-pulse">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-5 w-40 rounded bg-slate-100" />
                  <div className="h-3 w-24 rounded bg-slate-100" />
                </div>
                <div className="h-6 w-24 rounded-full bg-slate-100" />
              </div>
              <div className="h-2 w-full rounded bg-slate-100" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="h-20 rounded-xl bg-slate-50" />
                <div className="h-20 rounded-xl bg-slate-50" />
                <div className="h-20 rounded-xl bg-slate-50" />
              </div>
            </div>
          )}

          {!loading && parcel && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tracking number</p>
                    <div className="mt-1 flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                        {parcel.numero_suivi}
                      </span>
                      <StatusPill value={parcel.statut} variant="status" />
                      {parcel.priorite && <StatusPill value={parcel.priorite} variant="priority" />}
                    </div>
                    <p className="mt-2 text-sm text-slate-500 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
                      Last update: <span className="font-mono text-slate-600">{formatTimestamp(parcel.updated_at || parcel.created_at || parcel.date_creation)}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Parcel ID</p>
                    <p className="font-mono text-sm text-slate-700 mt-1">#{parcel.id}</p>
                  </div>
                </div>

                <div className="px-6 py-6 border-b border-slate-200">
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <h2 className="text-sm font-semibold text-slate-900">Delivery progress</h2>
                    {isException && (
                      <span className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
                        Delivery exception: {parcel.statut?.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-5 gap-2 sm:gap-4">
                    {TRACK_STEPS.map((step, idx) => {
                      const reached = !isException && idx <= currentStep;
                      const current = !isException && idx === currentStep;
                      return (
                        <div key={step.key} className="relative flex flex-col items-center text-center">
                          <div className="w-full flex items-center">
                            <div className={`h-1 flex-1 rounded-full ${idx === 0 ? 'bg-transparent' : reached ? 'bg-blue-500' : 'bg-slate-200'}`} />
                            <div
                              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 shrink-0 ${
                                reached
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'bg-white border-slate-300 text-slate-400'
                              } ${current ? 'ring-4 ring-blue-100' : ''}`}
                            >
                              {reached ? (
                                <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                              ) : (
                                <span className="text-[11px] font-semibold">{idx + 1}</span>
                              )}
                            </div>
                            <div className={`h-1 flex-1 rounded-full ${idx === TRACK_STEPS.length - 1 ? 'bg-transparent' : idx < currentStep && !isException ? 'bg-blue-500' : 'bg-slate-200'}`} />
                          </div>
                          <span className={`mt-2 text-[10px] sm:text-xs font-medium leading-tight ${reached ? 'text-slate-900' : 'text-slate-400'}`}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-slate-500 mb-2">
                      <MapPin className="w-4 h-4" strokeWidth={1.75} />
                      <span className="text-xs font-semibold uppercase tracking-wider">Destination</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 leading-relaxed">
                      {parcel.adresse_livraison || parcel.adresse || '—'}
                    </p>
                    {parcel.zone?.nom && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        Zone: <span className="font-medium text-slate-700">{parcel.zone.nom}</span>
                      </p>
                    )}
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-slate-500 mb-2">
                      <Weight className="w-4 h-4" strokeWidth={1.75} />
                      <span className="text-xs font-semibold uppercase tracking-wider">Shipment details</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {parcel.description || 'Standard shipment'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>Weight: <span className="font-mono text-slate-700">{parcel.poids != null ? `${parcel.poids} kg` : '—'}</span></span>
                      <span>Priority: <span className="font-mono text-slate-700">{parcel.priorite || 'normale'}</span></span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-slate-500 mb-2">
                      <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                      <span className="text-xs font-semibold uppercase tracking-wider">Proof of delivery</span>
                    </div>
                    {parcel.preuve_livraison ? (
                      <div className="space-y-1.5">
                        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                          Delivered & confirmed
                        </p>
                        <p className="font-mono text-xs text-slate-600 break-all bg-emerald-50 border border-emerald-100 rounded-md px-2.5 py-2">
                          {parcel.preuve_livraison}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-slate-700">Pending delivery</p>
                        <p className="text-xs text-slate-500">Proof will appear here once the parcel is delivered.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Tracking history</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Latest events for this shipment</p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full">
                    {history.length} event{history.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="mt-6 relative pl-2">
                  <div className="absolute left-[15px] top-2 bottom-2 w-px bg-slate-200" />
                  <div className="space-y-6">
                    {history.map((event, idx) => {
                      const isLatest = idx === 0;
                      const eventTime = event.date_evenement || event.created_at || event.timestamp;
                      return (
                        <div key={event.id ?? idx} className="relative flex gap-4">
                          <div className="relative z-10 mt-1.5 shrink-0">
                            <span
                              className={`block w-3.5 h-3.5 rounded-full border-2 ${
                                isLatest
                                  ? 'bg-blue-600 border-blue-600 ring-4 ring-blue-50'
                                  : 'bg-white border-slate-300'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0 pb-1">
                            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <StatusPill value={event.statut} variant="status" />
                                  {isLatest && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-700">Latest</span>
                                  )}
                                </div>
                                {event.commentaire && (
                                  <p className="text-sm text-slate-700">{event.commentaire}</p>
                                )}
                                {event.localisation && (
                                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                                    {event.localisation}
                                  </p>
                                )}
                                {event.preuve_livraison && (
                                  <p className="text-xs text-emerald-700 font-mono bg-emerald-50 border border-emerald-100 inline-block px-2 py-1 rounded">
                                    Proof: {event.preuve_livraison}
                                  </p>
                                )}
                              </div>
                              <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
                                {formatTimestamp(eventTime)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {!loading && !parcel && !error && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm">
              <EmptyState
                title={searched ? 'No parcel found' : 'Track a shipment'}
                description={
                  searched
                    ? 'Check the tracking number and try again. Make sure it matches the numero_suivi on your receipt.'
                    : 'Enter a tracking number above to see live status, delivery progress, and event history.'
                }
              />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 TawsilTech. Reliable delivery, visible every step.</span>
          <span className="font-mono text-slate-400">SDMS Platform</span>
        </div>
      </footer>
    </div>
  );
}
