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
import type { Destinataire } from '../types';
import Modal from '../components/Modal';
import {
  EmptyState,
  ErrorAlert,
  SuccessToast,
  TableSkeleton,
} from '../components/Feedback';
import { useToast } from '../hooks/useToast';

const PAGE_SIZE = 10;

interface DestinataireFormState {
  nom: string;
  email: string;
  telephone: string;
  adresse: string;
  ville: string;
  code_postal: string;
}

const EMPTY_DEST: DestinataireFormState = {
  nom: '',
  email: '',
  telephone: '',
  adresse: '',
  ville: '',
  code_postal: '',
};

export default function DestinatairesView() {
  const [destinataires, setDestinataires] = useState<Destinataire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toastMessage, showToast, clearToast } = useToast();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<DestinataireFormState>(EMPTY_DEST);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    api
      .get('/destinataires/')
      .then((res) => setDestinataires(extractList<Destinataire>(res.data)))
      .catch((err: unknown) =>
        setError(formatApiError(err, 'Failed to load destinataires'))
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return destinataires;
    return destinataires.filter((d) =>
      [d.nom, d.email, d.telephone, d.adresse, d.ville, d.code_postal, String(d.id)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [destinataires, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_DEST);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (dest: Destinataire) => {
    setEditingId(dest.id);
    setForm({
      nom: dest.nom || '',
      email: dest.email || '',
      telephone: dest.telephone || '',
      adresse: dest.adresse || '',
      ville: dest.ville || '',
      code_postal: dest.code_postal || '',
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
      adresse: form.adresse.trim() || undefined,
      ville: form.ville.trim() || undefined,
      code_postal: form.code_postal.trim() || undefined,
    };

    try {
      if (editingId != null) {
        const res = await api.put<Destinataire>(`/destinataires/${editingId}`, payload);
        setDestinataires((prev) =>
          prev.map((d) => (d.id === editingId ? { ...d, ...res.data } : d))
        );
        showToast(`Destinataire "${payload.nom}" updated.`);
      } else {
        const res = await api.post<Destinataire>('/destinataires/', payload);
        setDestinataires((prev) => [...prev, res.data]);
        showToast(`Destinataire "${res.data.nom}" created.`);
      }
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(formatApiError(err, 'Failed to save destinataire'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await api.delete(`/destinataires/${id}`);
      setDestinataires((prev) => prev.filter((item) => item.id !== id));
      showToast(`Destinataire #${id} deleted.`);
    } catch (err: unknown) {
      setError(formatApiError(err, 'Failed to delete destinataire'));
    }
  };

  const inputClass =
    'w-full px-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-1.5">Directory</p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Recipients</h1>
          <p className="text-sm text-slate-500 mt-1">Registered parcel recipients and delivery addresses.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>New recipient</span>
        </button>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
        <div className="relative max-w-sm">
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
            placeholder="Search name, phone, city..."
            className="w-full pl-8 pr-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/80">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-semibold">ID</th>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Phone</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Address</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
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
                        search
                          ? 'No destinataires match your search'
                          : 'No destinataires registered'
                      }
                      description={
                        search
                          ? 'Clear the search input to view all recipients.'
                          : 'Add a recipient record to speed up parcel creation.'
                      }
                      action={
                        search ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSearch('');
                              setPage(1);
                            }}
                            className="px-3 py-1 rounded-md border border-slate-200 bg-white text-xs text-blue-600 hover:bg-slate-50/70"
                          >
                            Clear search
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                paginated.map((dest) => (
                  <tr key={dest.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">#{dest.id}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {dest.nom}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap">
                      {dest.telephone || '—'}
                    </td>
                    <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                      {dest.email || '—'}
                    </td>
                    <td className="px-5 py-3 text-slate-500 max-w-xs truncate">
                      {[dest.adresse, dest.ville, dest.code_postal]
                        .filter(Boolean)
                        .join(', ') || '—'}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(dest)}
                          className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50/70"
                          aria-label="Edit destinataire"
                        >
                          <Pencil className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(dest.id)}
                          className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-500 hover:text-rose-600 hover:bg-slate-50/70"
                          aria-label="Delete destinataire"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
        title={
          editingId != null
            ? `Edit Destinataire #${editingId}`
            : 'Create Destinataire'
        }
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
              placeholder="Salma Idrissi"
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
                placeholder="+212 611 111111"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="salma@example.com"
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">Address</label>
            <input
              type="text"
              value={form.adresse}
              onChange={(e) => setForm({ ...form, adresse: e.target.value })}
              placeholder="22 Bd Zerktouni"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">City</label>
              <input
                type="text"
                value={form.ville}
                onChange={(e) => setForm({ ...form, ville: e.target.value })}
                placeholder="Casablanca"
                className={inputClass}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Postal Code</label>
              <input
                type="text"
                value={form.code_postal}
                onChange={(e) => setForm({ ...form, code_postal: e.target.value })}
                placeholder="20000"
                className={`${inputClass} font-mono`}
              />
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
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
              <span>{saving ? 'Saving...' : 'Save Destinataire'}</span>
            </button>
          </div>
        </form>
      </Modal>

      <SuccessToast message={toastMessage} onClose={clearToast} />
    </div>
  );
}
