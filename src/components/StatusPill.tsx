interface StatusPillProps {
  value?: string | null;
  variant?: 'status' | 'priority' | 'role';
}

const STATUS_STYLES: Record<string, string> = {
  cree: 'border-slate-200 bg-slate-100 text-slate-700',
  en_attente: 'border-slate-200 bg-slate-100 text-slate-700',
  collecte: 'border-blue-200 bg-blue-50 text-blue-700',
  pris_en_charge: 'border-blue-200 bg-blue-50 text-blue-700',
  en_stock: 'border-amber-200 bg-amber-50 text-amber-700',
  en_transit: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  en_cours_livraison: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  livre: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  annule: 'border-rose-200 bg-rose-50 text-rose-700',
  retourne: 'border-rose-200 bg-rose-50 text-rose-700',
};

const PRIORITY_STYLES: Record<string, string> = {
  basse: 'border-slate-200 bg-slate-100 text-slate-600',
  normale: 'border-sky-200 bg-sky-50 text-sky-700',
  haute: 'border-rose-200 bg-rose-50 text-rose-700',
  urgente: 'border-rose-200 bg-rose-50 text-rose-700',
  express: 'border-rose-200 bg-rose-50 text-rose-700',
};

const ROLE_STYLES: Record<string, string> = {
  admin: 'border-blue-200 bg-blue-50 text-blue-700',
  client: 'border-slate-200 bg-slate-100 text-slate-700',
  livreur: 'border-amber-200 bg-amber-50 text-amber-700',
  destinataire: 'border-slate-200 bg-slate-100 text-slate-600',
};

function formatStatusLabel(value?: string | null): string {
  if (!value) return '—';
  return value.replace(/_/g, ' ');
}

export default function StatusPill({ value, variant = 'status' }: StatusPillProps) {
  const normalized = (value || '').toLowerCase().trim();
  const map =
    variant === 'priority'
      ? PRIORITY_STYLES
      : variant === 'role'
        ? ROLE_STYLES
        : STATUS_STYLES;
  const classes = map[normalized] || 'border-slate-200 bg-slate-100 text-slate-600';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border font-mono text-[10px] font-medium uppercase tracking-wider whitespace-nowrap ${classes}`}
    >
      {formatStatusLabel(value)}
    </span>
  );
}
