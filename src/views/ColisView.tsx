import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import api, { extractList, formatApiError } from '../services/api';
import type { Colis, Destinataire, Livreur, Zone } from '../types';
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

const STATUT_OPTIONS = ['cree', 'collecte', 'en_stock', 'en_transit', 'livre'];
const PRIORITE_OPTIONS = ['basse', 'normale', 'haute'];
const PAGE_SIZE = 10;

interface ColisFormState {
  numero_suivi: string;
  description: string;
  poids: string;
  statut: string;
  priorite: string;
  adresse_livraison: string;
  zone_id: string;
  destinataire_id: string;
}

const EMPTY_FORM: ColisFormState = {
  numero_suivi: '',
  description: '',
  poids: '',
  statut: 'cree',
  priorite: 'normale',
  adresse_livraison: '',
  zone_id: '',
  destinataire_id: '',
};

export default function ColisView() {
  const [colis, setColis] = useState<Colis[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [destinataires, setDestinataires] = useState<Destinataire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toastMessage, showToast, clearToast } = useToast();

  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [prioriteFilter, setPrioriteFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ColisFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [assignTarget, setAssignTarget] = useState<Colis | null>(null);
  const [selectedLivreurId, setSelectedLivreurId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/colis/'),
      api.get('/zones/').catch(() => ({ data: [] })),
      api.get('/livreur/livreurs').catch(() => ({ data: [] })),
      api.get('/destinataires/').catch(() => ({ data: [] })),
    ])
      .then(([colisRes, zonesRes, livreursRes, destRes]) => {
        if (!active) return;
        setColis(extractList<Colis>(colisRes.data));
        setZones(extractList<Zone>(zonesRes.data));
        setLivreurs(extractList<Livreur>(livreursRes.data));
        setDestinataires(extractList<Destinataire>(destRes.data));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(formatApiError(err, 'Failed to load colis'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const zoneMap = useMemo(() => {
    const map = new Map<number, Zone>();
    zones.forEach((z) => map.set(z.id, z));
    return map;
  }, [zones]);

  const livreurMap = useMemo(() => {
    const map = new Map<number, Livreur>();
    livreurs.forEach((l) => map.set(l.id, l));
    return map;
  }, [livreurs]);

  const hasActiveFilters = Boolean(
    search.trim() || statutFilter || zoneFilter || prioriteFilter
  );

  const clearFilters = () => {
    setSearch('');
    setStatutFilter('');
    setZoneFilter('');
    setPrioriteFilter('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return colis.filter((item) => {
      if (statutFilter && item.statut !== statutFilter) return false;
      if (zoneFilter && String(item.zone_id ?? '') !== zoneFilter) return false;
      if (prioriteFilter && (item.priorite || 'normale') !== prioriteFilter) return false;
      if (q) {
        const haystack = [
          item.numero_suivi,
          item.description,
          item.adresse_livraison,
          item.adresse,
          String(item.id),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [colis, search, statutFilter, zoneFilter, prioriteFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (item: Colis) => {
    setEditingId(item.id);
    setForm({
      numero_suivi: item.numero_suivi || '',
      description: item.description || '',
      poids: item.poids != null ? String(item.poids) : '',
      statut: item.statut || 'cree',
      priorite: item.priorite || 'normale',
      adresse_livraison: item.adresse_livraison || item.adresse || '',
      zone_id: item.zone_id != null ? String(item.zone_id) : '',
      destinataire_id: item.destinataire_id != null ? String(item.destinataire_id) : '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const payload: Record<string, unknown> = {
      description: form.description.trim() || undefined,
      poids: form.poids ? Number(form.poids) : undefined,
      statut: form.statut,
      priorite: form.priorite,
      adresse_livraison: form.adresse_livraison.trim(),
      zone_id: form.zone_id ? Number(form.zone_id) : undefined,
      destinataire_id: form.destinataire_id ? Number(form.destinataire_id) : undefined,
    };
    if (form.numero_suivi.trim()) {
      payload.numero_suivi = form.numero_suivi.trim();
    }

    try {
      if (editingId != null) {
        const res = await api.put<Colis>(`/colis/${editingId}`, payload);
        setColis((prev) =>
          prev.map((item) => (item.id === editingId ? { ...item, ...res.data } : item))
        );
        showToast(`Colis #${editingId} updated.`);
      } else {
        const res = await api.post<Colis>('/colis/', payload);
        setColis((prev) => [res.data, ...prev]);
        showToast(`Colis ${res.data.numero_suivi || ''} created.`);
      }
      setFormOpen(false);
    } catch (err: unknown) {
      setFormError(formatApiError(err, 'Unable to save colis'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await api.delete(`/colis/${id}`);
      setColis((prev) => prev.filter((item) => item.id !== id));
      showToast(`Colis #${id} deleted.`);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Unable to delete colis'));
    }
  };

  const openAssignModal = (item: Colis) => {
    setAssignTarget(item);
    setSelectedLivreurId(item.livreur_id != null ? String(item.livreur_id) : '');
    setAssignError('');
  };

  const matchedLivreurs = useMemo(() => {
    if (!assignTarget) return [];
    if (assignTarget.zone_id == null) return livreurs;
    return livreurs.filter((l) => l.zone_id === assignTarget.zone_id);
  }, [assignTarget, livreurs]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !selectedLivreurId) return;
    setAssigning(true);
    setAssignError('');

    const livreurIdNum = Number(selectedLivreurId);
    try {
      let updated: Colis | null = null;
      const attempts = [
        () => api.patch<Colis>(`/colis/${assignTarget.id}/assign`, { livreur_id: livreurIdNum }),
        () => api.put<Colis>(`/colis/${assignTarget.id}/assign`, { livreur_id: livreurIdNum }),
        () => api.put<Colis>(`/colis/${assignTarget.id}`, { livreur_id: livreurIdNum }),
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

      setColis((prev) =>
        prev.map((item) =>
          item.id === assignTarget.id
            ? { ...item, ...updated, livreur_id: livreurIdNum }
            : item
        )
      );
      showToast(`Assigned courier to ${assignTarget.numero_suivi}.`);
      setAssignTarget(null);
    } catch (err: unknown) {
      setAssignError(formatApiError(err, 'Failed to assign livreur'));
    } finally {
      setAssigning(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Colis</h1>
          <p className="text-sm text-slate-500 mt-1">
            Parcel registry, filters, CRUD, and zone-matched courier dispatch
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>New Colis</span>
        </button>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative lg:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search tracking, address..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm"
          />
        </div>
        <select value={statutFilter} onChange={(e) => { setStatutFilter(e.target.value); setPage(1); }} className={inputClass}>
          <option value="">All statuses</option>
          {STATUT_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={zoneFilter} onChange={(e) => { setZoneFilter(e.target.value); setPage(1); }} className={inputClass}>
          <option value="">All zones</option>
          {zones.map((z) => <option key={z.id} value={String(z.id)}>{z.nom}</option>)}
        </select>
        <select value={prioriteFilter} onChange={(e) => { setPrioriteFilter(e.target.value); setPage(1); }} className={inputClass}>
          <option value="">All priorities</option>
          {PRIORITE_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/80">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-semibold">ID</th>
                <th className="px-5 py-3 font-semibold">numero_suivi</th>
                <th className="px-5 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3 font-semibold">Priorite</th>
                <th className="px-5 py-3 font-semibold">Zone</th>
                <th className="px-5 py-3 font-semibold">Livreur</th>
                <th className="px-5 py-3 font-semibold">Updated</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <TableSkeleton rows={6} cols={8} />
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      title={
                        hasActiveFilters
                          ? 'No parcels match your filters'
                          : 'No parcels registered'
                      }
                      description={
                        hasActiveFilters
                          ? 'Try adjusting your search query or filter selections.'
                          : 'Create your first colis record to get started.'
                      }
                      action={
                        hasActiveFilters ? (
                          <button
                            type="button"
                            onClick={clearFilters}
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
                paginated.map((item) => {
                  const zoneName =
                    item.zone?.nom ||
                    (item.zone_id != null ? zoneMap.get(item.zone_id)?.nom : undefined) ||
                    '—';
                  const livreurName =
                    item.livreur?.nom ||
                    (item.livreur_id != null
                      ? livreurMap.get(item.livreur_id)?.nom
                      : undefined);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs text-slate-500">#{item.id}</td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-900 whitespace-nowrap">
                        <Link
                          to={`/suivi?q=${encodeURIComponent(item.numero_suivi)}`}
                          className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
                        >
                          {item.numero_suivi}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill value={item.statut} variant="status" />
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill
                          value={item.priorite || 'normale'}
                          variant="priority"
                        />
                      </td>
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                        {zoneName}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        {livreurName ? (
                          <span className="text-slate-900">{livreurName}</span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-medium">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {formatTimestamp(item.updated_at || item.created_at)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openAssignModal(item)}
                            title="Assign zone-matched livreur"
                            className="px-2 py-1 rounded-md border border-slate-200 bg-white text-blue-600 hover:bg-slate-50/70 inline-flex items-center gap-1 text-[11px] font-mono"
                          >
                            <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Assign</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit colis"
                            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50/70"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            title="Delete colis"
                            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:bg-slate-50/70"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-xs">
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
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <span className="font-mono text-[11px] text-slate-600 px-2">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50/70 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={formOpen}
        title={editingId != null ? `Edit Colis #${editingId}` : 'Create Colis'}
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <ErrorAlert message={formError} onDismiss={() => setFormError('')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Tracking (optional)</label>
              <input
                type="text"
                value={form.numero_suivi}
                onChange={(e) => setForm({ ...form, numero_suivi: e.target.value })}
                placeholder="Auto-generated if blank"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.poids}
                onChange={(e) => setForm({ ...form, poids: e.target.value })}
                placeholder="2.5"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Delivery Address</label>
            <input
              type="text"
              required
              value={form.adresse_livraison}
              onChange={(e) => setForm({ ...form, adresse_livraison: e.target.value })}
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
              placeholder="Electronics package"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Statut</label>
              <select
                value={form.statut}
                onChange={(e) => setForm({ ...form, statut: e.target.value })}
                className={inputClass}
              >
                {!STATUT_OPTIONS.includes(form.statut) && (
                  <option value={form.statut}>{form.statut.replace(/_/g, ' ')}</option>
                )}
                {STATUT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Priorite</label>
              <select
                value={form.priorite}
                onChange={(e) => setForm({ ...form, priorite: e.target.value })}
                className={inputClass}
              >
                {!PRIORITE_OPTIONS.includes(form.priorite) && (
                  <option value={form.priorite}>{form.priorite}</option>
                )}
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
                onChange={(e) => setForm({ ...form, destinataire_id: e.target.value })}
                className={inputClass}
              >
                <option value="">Select recipient</option>
                {destinataires.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
              <span>{saving ? 'Saving...' : 'Save Colis'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={assignTarget !== null}
        title={
          assignTarget
            ? `Assign Livreur — ${assignTarget.numero_suivi}`
            : 'Assign Livreur'
        }
        onClose={() => setAssignTarget(null)}
      >
        {assignTarget && (
          <form onSubmit={handleAssign} className="space-y-3">
            <ErrorAlert message={assignError} onDismiss={() => setAssignError('')} />

            <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Target zone</span>
                <span className="font-medium text-slate-900">
                  {assignTarget.zone?.nom ||
                    (assignTarget.zone_id != null
                      ? zoneMap.get(assignTarget.zone_id)?.nom || `Zone #${assignTarget.zone_id}`
                      : 'Unassigned zone')}
                </span>
              </div>
              <p className="text-slate-500 text-xs leading-relaxed">
                {assignTarget.zone_id != null
                  ? 'Showing couriers matched to this parcel zone.'
                  : 'Parcel has no zone set; showing all couriers.'}
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Zone-Matched Livreur</label>
              <select
                required
                value={selectedLivreurId}
                onChange={(e) => setSelectedLivreurId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="">Select a livreur</option>
                {matchedLivreurs.map((l) => (
                  <option key={l.id} value={String(l.id)}>
                    {l.nom}
                    {l.vehicule ? ` (${l.vehicule})` : ''}
                    {l.disponible === false ? ' [busy]' : ''}
                  </option>
                ))}
              </select>
              {matchedLivreurs.length === 0 && (
                <p className="text-xs text-amber-700">
                  No livreurs registered for this zone. Assign a livreur to the zone first.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={assigning || matchedLivreurs.length === 0}
                className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {assigning && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
                <span>{assigning ? 'Assigning...' : 'Confirm Assignment'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      <SuccessToast message={toastMessage} onClose={clearToast} />
    </div>
  );
}
