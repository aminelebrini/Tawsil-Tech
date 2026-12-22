import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api, { extractList, formatApiError } from '../services/api';
import type { Livreur, Zone } from '../types';
import Modal from '../components/Modal';
import {
  EmptyState,
  ErrorAlert,
  SuccessToast,
  TableSkeleton,
} from '../components/Feedback';
import { useToast } from '../hooks/useToast';

const PAGE_SIZE = 10;

interface LivreurFormState {
  nom: string;
  email: string;
  telephone: string;
  vehicule: string;
  zone_id: string;
  disponible: boolean;
}

const EMPTY_LIVREUR: LivreurFormState = {
  nom: '',
  email: '',
  telephone: '',
  vehicule: '',
  zone_id: '',
  disponible: true,
};

export default function LivreursView() {
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toastMessage, showToast, clearToast } = useToast();

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<LivreurFormState>(EMPTY_LIVREUR);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/livreur/livreurs'),
      api.get('/zones/').catch(() => ({ data: [] })),
    ])
      .then(([livRes, zonesRes]) => {
        setLivreurs(extractList<Livreur>(livRes.data));
        setZones(extractList<Zone>(zonesRes.data));
      })
      .catch((err: unknown) => setError(formatApiError(err, 'Failed to load livreurs')))
      .finally(() => setLoading(false));
  }, []);

  const zoneMap = useMemo(() => {
    const map = new Map<number, Zone>();
    zones.forEach((z) => map.set(z.id, z));
    return map;
  }, [zones]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return livreurs.filter((l) => {
      if (zoneFilter && String(l.zone_id ?? '') !== zoneFilter) return false;
      if (q) {
        const haystack = [l.nom, l.email, l.telephone, l.vehicule, String(l.id)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [livreurs, search, zoneFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_LIVREUR);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (livreur: Livreur) => {
    setEditingId(livreur.id);
    setForm({
      nom: livreur.nom || '',
      email: livreur.email || '',
      telephone: livreur.telephone || '',
      vehicule: livreur.vehicule || '',
      zone_id: livreur.zone_id != null ? String(livreur.zone_id) : '',
      disponible: livreur.disponible !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      nom: form.nom.trim(),
      email: form.email.trim() || undefined,
      telephone: form.telephone.trim() || undefined,
      vehicule: form.vehicule.trim() || undefined,
      zone_id: form.zone_id ? Number(form.zone_id) : undefined,
      disponible: form.disponible,
    };

    try {
      if (editingId != null) {
        const attempts = [
          () => api.put<Livreur>(`/livreur/update_livreur/${editingId}`, payload),
          () => api.put<Livreur>(`/livreur/livreurs/${editingId}`, payload),
          () => api.put<Livreur>(`/livreur/${editingId}`, payload),
        ];
        let updated: Livreur | null = null;
        let lastErr: unknown;
        for (const attempt of attempts) {
          try {
            const res = await attempt();
            updated = res.data;
            break;
          } catch (err: unknown) {
            lastErr = err;
            const status = (err as { response?: { status?: number } }).response?.status;
            if (status !== 404 && status !== 405) throw err;
          }
        }
        if (!updated) throw lastErr;
        setLivreurs((prev) =>
          prev.map((l) => (l.id === editingId ? { ...l, ...updated } : l))
        );
        showToast(`Livreur "${payload.nom}" updated.`);
      } else {
        const attempts = [
          () => api.post<Livreur>('/livreur/add_livreur', payload),
          () => api.post<Livreur>('/livreur/create_livreur', payload),
          () => api.post<Livreur>('/livreur/livreurs', payload),
          () => api.post<Livreur>('/livreur/', payload),
        ];
        let created: Livreur | null = null;
        let lastErr: unknown;
        for (const attempt of attempts) {
          try {
            const res = await attempt();
            created = res.data;
            break;
          } catch (err: unknown) {
            lastErr = err;
            const status = (err as { response?: { status?: number } }).response?.status;
            if (status !== 404 && status !== 405) throw err;
          }
        }
        if (!created) throw lastErr;
        setLivreurs((prev) => [...prev, created]);
        showToast(`Livreur "${created.nom}" created.`);
      }
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(formatApiError(err, 'Failed to save livreur'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await api.delete(`/livreur/delete_livreur/${id}`);
      setLivreurs((prev) => prev.filter((item) => item.id !== id));
      showToast(`Livreur #${id} deleted.`);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Failed to delete livreur'));
    }
  };

  const hasFilters = Boolean(search.trim() || zoneFilter);
  const inputClass =
    'w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-1.5">Fleet</p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Couriers</h1>
          <p className="text-sm text-slate-500 mt-1">Manage courier profiles, vehicles, and zone assignments.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>New courier</span>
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
            placeholder="Search name, phone, vehicle..."
            className="w-full pl-8 pr-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm"
          />
        </div>

        <select
          value={zoneFilter}
          onChange={(e) => {
            setZoneFilter(e.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All zones</option>
          {zones.map((z) => (
            <option key={z.id} value={String(z.id)}>
              {z.nom}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/80">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-semibold">ID</th>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Phone / Email</th>
                <th className="px-5 py-3 font-semibold">Vehicle</th>
                <th className="px-5 py-3 font-semibold">Zone</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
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
                          ? 'No livreurs match your filters'
                          : 'No livreurs registered'
                      }
                      description={
                        hasFilters
                          ? 'Clear active filters to inspect all couriers.'
                          : 'Add a courier to assign zone deliveries.'
                      }
                      action={
                        hasFilters ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSearch('');
                              setZoneFilter('');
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
                paginated.map((livreur) => {
                  const zoneName =
                    livreur.zone_id != null
                      ? zoneMap.get(livreur.zone_id)?.nom || `Zone #${livreur.zone_id}`
                      : '—';
                  const available = livreur.disponible !== false;

                  return (
                    <tr key={livreur.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs text-slate-500">
                        #{livreur.id}
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                        {livreur.nom}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap">
                        {livreur.telephone || livreur.email || '—'}
                      </td>
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                        {livreur.vehicule || '—'}
                      </td>
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                        {zoneName}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono text-[11px] uppercase ${
                            available
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-100 text-slate-500'
                          }`}
                        >
                          {available ? 'available' : 'busy'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(livreur)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50/70"
                            aria-label="Edit livreur"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(livreur.id)}
                            className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:bg-slate-50/70"
                            aria-label="Delete livreur"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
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
        title={editingId != null ? `Edit Livreur #${editingId}` : 'Create Livreur'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-3">
          <ErrorAlert message={formError} onDismiss={() => setFormError('')} />

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              placeholder="Karim Benali"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={form.telephone}
                onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                placeholder="+212 600 000000"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="karim@tawsiltech.ai"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Vehicle</label>
              <input
                type="text"
                value={form.vehicule}
                onChange={(e) => setForm({ ...form, vehicule: e.target.value })}
                placeholder="Moto / Van"
                className={inputClass}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Assigned Zone</label>
              <select
                value={form.zone_id}
                onChange={(e) => setForm({ ...form, zone_id: e.target.value })}
                className={inputClass}
              >
                <option value="">No zone</option>
                {zones.map((z) => (
                  <option key={z.id} value={String(z.id)}>
                    {z.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600 pt-1">
            <input
              type="checkbox"
              checked={form.disponible}
              onChange={(e) => setForm({ ...form, disponible: e.target.checked })}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500/20"
            />
            <span>Available for dispatch</span>
          </label>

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
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
              <span>{saving ? 'Saving...' : 'Save Livreur'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <SuccessToast message={toastMessage} onClose={clearToast} />
    </div>
  );
}
