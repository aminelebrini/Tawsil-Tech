import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
} from 'lucide-react';
import api, { extractList, formatApiError, getStoredUser } from '../services/api';
import type { Colis, Livreur, Zone } from '../types';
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

const LIVREUR_STATUTS = ['collecte', 'en_stock', 'en_transit', 'livre'];
const PAGE_SIZE = 10;

export default function LivreurView() {
  const user = getStoredUser();
  const [parcels, setParcels] = useState<Colis[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const { toastMessage, showToast, clearToast } = useToast();

  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [page, setPage] = useState(1);

  const [activeParcel, setActiveParcel] = useState<Colis | null>(null);
  const [nextStatut, setNextStatut] = useState('en_transit');
  const [preuve, setPreuve] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');

  const fetchAssigned = async () => {
    const [zonesRes, livreursRes] = await Promise.all([
      api.get('/zones/').catch(() => ({ data: [] })),
      api.get('/livreur/livreurs').catch(() => ({ data: [] })),
    ]);
    const zoneList = extractList<Zone>(zonesRes.data);
    const livreurList = extractList<Livreur>(livreursRes.data);

    const matchedLivreur = livreurList.find(
      (l) =>
        (user?.id != null && l.user_id === user.id) ||
        (user?.email && l.email?.toLowerCase() === user.email.toLowerCase()) ||
        (user?.nom && l.nom?.toLowerCase() === user.nom.toLowerCase())
    );

    let list: Colis[] = [];
    const endpoints = ['/livreur/mes-colis', '/colis/livreur', '/colis/'];
    for (const ep of endpoints) {
      try {
        const res = await api.get(ep);
        list = extractList<Colis>(res.data);
        if (ep === '/colis/' && matchedLivreur) {
          list = list.filter((p) => p.livreur_id === matchedLivreur.id);
        }
        break;
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } }).response?.status;
        if (status !== 404 && status !== 405) {
          throw err;
        }
      }
    }

    return { zoneList, list };
  };

  const loadAssigned = async () => {
    setRefreshing(true);
    setError('');
    try {
      const { zoneList, list } = await fetchAssigned();
      setZones(zoneList);
      setParcels(list);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Failed to load assigned parcels'));
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAssigned()
      .then(({ zoneList, list }) => {
        if (!active) return;
        setZones(zoneList);
        setParcels(list);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(formatApiError(err, 'Failed to load assigned parcels'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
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
        const hay = [p.numero_suivi, p.adresse_livraison, p.adresse]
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

  const openStatusModal = (parcel: Colis) => {
    setActiveParcel(parcel);
    setNextStatut(
      LIVREUR_STATUTS.includes(parcel.statut) ? parcel.statut : 'en_transit'
    );
    setPreuve(parcel.preuve_livraison || '');
    setUpdateError('');
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeParcel) return;

    if (nextStatut === 'livre' && !preuve.trim()) {
      setUpdateError('preuve_livraison is required when marking a parcel as livre.');
      return;
    }

    setUpdating(true);
    setUpdateError('');

    const payload: Record<string, unknown> = {
      statut: nextStatut,
    };
    if (nextStatut === 'livre' || preuve.trim()) {
      payload.preuve_livraison = preuve.trim();
    }

    try {
      let updated: Colis | null = null;
      const attempts = [
        () => api.patch<Colis>(`/colis/${activeParcel.id}/statut`, payload),
        () => api.put<Colis>(`/colis/${activeParcel.id}/statut`, payload),
        () => api.patch<Colis>(`/colis/${activeParcel.id}`, payload),
        () => api.put<Colis>(`/colis/${activeParcel.id}`, payload),
      ];

      let lastErr: unknown;
      for (const attempt of attempts) {
        try {
          const res = await attempt();
          updated = res.data;
          break;
        } catch (err: unknown) {
          lastErr = err;
          const status = (err as { response?: { status?: number } }).response?.status;
          if (status !== 404 && status !== 405) {
            throw err;
          }
        }
      }

      if (!updated) throw lastErr;

      setParcels((prev) =>
        prev.map((item) =>
          item.id === activeParcel.id
            ? {
                ...item,
                ...updated,
                statut: nextStatut,
                preuve_livraison:
                  nextStatut === 'livre' ? preuve.trim() : item.preuve_livraison,
              }
            : item
        )
      );
      showToast(`Updated ${activeParcel.numero_suivi} to ${nextStatut}.`);
      setActiveParcel(null);
    } catch (err: unknown) {
      setUpdateError(formatApiError(err, 'Failed to update parcel status'));
    } finally {
      setUpdating(false);
    }
  };

  const inputClass =
    'w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-1.5">Courier workspace</p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Assigned parcels</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your active deliveries and confirm proof of delivery.</p>
        </div>
        <button
          type="button"
          onClick={loadAssigned}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs text-slate-900 hover:bg-slate-50/70 disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 text-blue-600 ${refreshing ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
          />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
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
          {LIVREUR_STATUTS.map((s) => (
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
                <th className="px-5 py-3 font-semibold">Updated</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <TableSkeleton rows={5} cols={7} />
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title={
                        hasFilters
                          ? 'No assigned parcels match your filters'
                          : 'No parcels assigned'
                      }
                      description={
                        hasFilters
                          ? 'Clear active filters to view your full manifest.'
                          : 'Parcels dispatched to your zone will appear here.'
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
                      ? zoneMap.get(parcel.zone_id)?.nom || `Zone #${parcel.zone_id}`
                      : undefined) ||
                    'Unassigned';

                  return (
                    <tr key={parcel.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs text-slate-900 whitespace-nowrap font-medium">
                        {parcel.numero_suivi}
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
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-white font-mono text-[11px] text-slate-600">
                          <MapPin className="w-3 h-3 text-blue-600" strokeWidth={1.75} />
                          {zoneName}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600 max-w-xs truncate">
                        {parcel.adresse_livraison || parcel.adresse || '—'}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {formatTimestamp(parcel.updated_at || parcel.created_at)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openStatusModal(parcel)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-blue-600 hover:bg-slate-50/70 font-mono text-[11px]"
                        >
                          <CheckCircle2 className="w-3 h-3" strokeWidth={1.75} />
                          <span>Update</span>
                        </button>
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
        open={activeParcel !== null}
        title={
          activeParcel
            ? `Update Status — ${activeParcel.numero_suivi}`
            : 'Update Status'
        }
        onClose={() => setActiveParcel(null)}
      >
        {activeParcel && (
          <form onSubmit={handleStatusUpdate} className="space-y-3">
            <ErrorAlert message={updateError} onDismiss={() => setUpdateError('')} />

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">New Statut</label>
              <select
                value={nextStatut}
                onChange={(e) => setNextStatut(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {LIVREUR_STATUTS.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">
                Proof of delivery{' '}
                {nextStatut === 'livre' ? (
                  <span className="text-rose-600 font-normal">(required)</span>
                ) : (
                  <span className="text-slate-400 font-normal">(optional)</span>
                )}
              </label>
              <input
                type="text"
                required={nextStatut === 'livre'}
                value={preuve}
                onChange={(e) => setPreuve(e.target.value)}
                placeholder="Signature / OTP code / Photo reference"
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 shadow-sm font-mono text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setActiveParcel(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {updating && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
                <span>{updating ? 'Updating...' : 'Save Status'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <SuccessToast message={toastMessage} onClose={clearToast} />
    </div>
  );
}
