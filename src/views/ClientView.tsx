import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import api, { extractList, formatApiError, getStoredUser } from '../services/api';
import type { Colis, Destinataire, Zone } from '../types';
import StatusPill from '../components/StatusPill';
import Modal from '../components/Modal';
import {
  EmptyState,
  ErrorAlert,
  SuccessToast,
  TableSkeleton,
} from '../components/Feedback';
import { useToast } from '../hooks/useToast';
import { formatTimestamp } from '../utils/format';

const PRIORITE_OPTIONS = ['basse', 'normale', 'haute'];
const STATUT_OPTIONS = ['cree', 'collecte', 'en_stock', 'en_transit', 'livre'];
const PAGE_SIZE = 10;

export default function ClientView() {
  const user = getStoredUser();
  const [parcels, setParcels] = useState<Colis[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [destinataires, setDestinataires] = useState<Destinataire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toastMessage, showToast, clearToast } = useToast();

  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({
    adresse_livraison: '',
    description: '',
    poids: '',
    priorite: 'normale',
    zone_id: '',
    destinataire_id: '',
  });

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        let parcelList: Colis[] = [];
        const parcelEndpoints = ['/colis/mes-colis', '/colis/client', '/colis/'];
        for (const endpoint of parcelEndpoints) {
          try {
            const res = await api.get(endpoint);
            parcelList = extractList<Colis>(res.data);
            if (endpoint === '/colis/' && user?.id != null) {
              const hasClientId = parcelList.some((p) => p.client_id != null);
              if (hasClientId) {
                parcelList = parcelList.filter((p) => p.client_id === user.id);
              }
            }
            break;
          } catch (err: unknown) {
            const status = (err as { response?: { status?: number } }).response?.status;
            if (status !== 404 && status !== 405) {
              throw err;
            }
          }
        }

        const [zonesRes, destRes] = await Promise.all([
          api.get('/zones/').catch(() => ({ data: [] })),
          api.get('/destinataires/').catch(() => ({ data: [] })),
        ]);

        if (!active) return;
        setParcels(parcelList);
        setZones(extractList<Zone>(zonesRes.data));
        setDestinataires(extractList<Destinataire>(destRes.data));
      } catch (err: unknown) {
        if (!active) return;
        setError(formatApiError(err, 'Failed to load your parcels'));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchInitial();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoneMap = useMemo(() => {
    const map = new Map<number, Zone>();
    zones.forEach((z) => map.set(z.id, z));
    return map;
  }, [zones]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parcels.filter((p) => {
      if (statutFilter && p.statut !== statutFilter) return false;
      if (q) {
        const hay = [
          p.numero_suivi,
          p.adresse_livraison,
          p.adresse,
          p.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [parcels, search, statutFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const hasFilters = Boolean(search.trim() || statutFilter);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');

    const payload: Record<string, unknown> = {
      adresse_livraison: form.adresse_livraison.trim(),
      description: form.description.trim() || undefined,
      poids: form.poids ? Number(form.poids) : undefined,
      priorite: form.priorite,
      zone_id: form.zone_id ? Number(form.zone_id) : undefined,
      destinataire_id: form.destinataire_id ? Number(form.destinataire_id) : undefined,
      client_id: user?.id,
    };

    try {
      const res = await api.post<Colis>('/colis/', payload);
      setParcels((prev) => [res.data, ...prev]);
      setForm({
        adresse_livraison: '',
        description: '',
        poids: '',
        priorite: 'normale',
        zone_id: '',
        destinataire_id: '',
      });
      setModalOpen(false);
      showToast(`Delivery request ${res.data.numero_suivi || ''} submitted.`);
    } catch (err: unknown) {
      setSubmitError(formatApiError(err, 'Failed to submit delivery request'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-1.5">Client workspace</p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">My parcels</h1>
          <p className="text-sm text-slate-500 mt-1">Track your shipments and create new delivery requests.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmitError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>New delivery request</span>
        </button>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search tracking number, address..."
            className="w-full pl-8 pr-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm"
          />
        </div>

        <select
          value={statutFilter}
          onChange={(e) => {
            setStatutFilter(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} max-w-full`}
        >
          <option value="">All statuses</option>
          {STATUT_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/80">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-semibold">Tracking</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Priority</th>
                <th className="px-5 py-3 font-semibold">Zone</th>
                <th className="px-5 py-3 font-semibold">Address</th>
                <th className="px-5 py-3 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <TableSkeleton rows={5} cols={6} />
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title={
                        hasFilters
                          ? 'No parcels match your filters'
                          : 'No parcels submitted yet'
                      }
                      description={
                        hasFilters
                          ? 'Clear active filters to see all your parcels.'
                          : 'Submit a delivery request to create your first shipment.'
                      }
                      action={
                        hasFilters ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSearch('');
                              setStatutFilter('');
                              setPage(1);
                            }}
                            className="px-3 py-1 rounded-md border border-slate-200 bg-white text-xs text-blue-600 hover:bg-slate-50/70"
                          >
                            Clear filters
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginated.map((parcel) => {
                  const zoneName =
                    parcel.zone?.nom ||
                    (parcel.zone_id != null
                      ? zoneMap.get(parcel.zone_id)?.nom
                      : undefined) ||
                    '—';
                  return (
                    <tr key={parcel.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs text-slate-900 whitespace-nowrap">
                        <Link
                          to={`/suivi?q=${encodeURIComponent(parcel.numero_suivi)}`}
                          className="text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          {parcel.numero_suivi}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill value={parcel.statut} variant="status" />
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill
                          value={parcel.priorite || 'normale'}
                          variant="priority"
                        />
                      </td>
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500" strokeWidth={1.75} />
                          {zoneName}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600 max-w-xs truncate">
                        {parcel.adresse_livraison || parcel.adresse || '—'}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {formatTimestamp(parcel.created_at || parcel.date_creation)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="font-mono text-slate-500">
            {filtered.length === 0
              ? '0 results'
              : `${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(
                  currentPage * PAGE_SIZE,
                  filtered.length
                )} of ${filtered.length}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50/70 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <span className="font-mono text-xs text-slate-600 px-2 min-w-[52px] text-center">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50/70 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title="Create Delivery Request"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateRequest} className="space-y-3">
          <ErrorAlert message={submitError} onDismiss={() => setSubmitError('')} />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Delivery Address</label>
            <input
              type="text"
              required
              value={form.adresse_livraison}
              onChange={(e) =>
                setForm({ ...form, adresse_livraison: e.target.value })
              }
              placeholder="14 Rue Mohammed V, Casablanca"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Package contents"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.poids}
                onChange={(e) => setForm({ ...form, poids: e.target.value })}
                placeholder="1.5"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Priority</label>
              <select
                value={form.priorite}
                onChange={(e) => setForm({ ...form, priorite: e.target.value })}
                className={inputClass}
              >
                {PRIORITE_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Zone</label>
              <select
                value={form.zone_id}
                onChange={(e) => setForm({ ...form, zone_id: e.target.value })}
                className={inputClass}
              >
                <option value="">Select zone</option>
                {zones.map((z) => (
                  <option key={z.id} value={String(z.id)}>
                    {z.nom}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Destinataire</label>
              <select
                value={form.destinataire_id}
                onChange={(e) =>
                  setForm({ ...form, destinataire_id: e.target.value })
                }
                className={inputClass}
              >
                <option value="">Optional recipient</option>
                {destinataires.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Send className="w-4 h-4" strokeWidth={1.75} />
              )}
              <span>{submitting ? 'Submitting...' : 'Submit request'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <SuccessToast message={toastMessage} onClose={clearToast} />
    </div>
  );
}
