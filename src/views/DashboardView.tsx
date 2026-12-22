import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Package, Truck, Users } from 'lucide-react';
import api, { extractList, formatApiError } from '../services/api';
import type { Colis, Destinataire, Livreur, Zone } from '../types';
import StatusPill from '../components/StatusPill';
import { EmptyState, ErrorAlert, TableSkeleton } from '../components/Feedback';
import { formatTimestamp } from '../utils/format';

export default function DashboardView() {
  const [colis, setColis] = useState<Colis[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [livreurs, setLivreurs] = useState<Livreur[]>([]);
  const [destinataires, setDestinataires] = useState<Destinataire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/colis/'),
      api.get('/zones/'),
      api.get('/livreur/livreurs'),
      api.get('/destinataires/'),
    ])
      .then(([colisRes, zonesRes, livreursRes, destRes]) => {
        setColis(extractList<Colis>(colisRes.data));
        setZones(extractList<Zone>(zonesRes.data));
        setLivreurs(extractList<Livreur>(livreursRes.data));
        setDestinataires(extractList<Destinataire>(destRes.data));
      })
      .catch((err: unknown) => {
        setError(formatApiError(err, 'Failed to load dashboard metrics'));
      })
      .finally(() => setLoading(false));
  }, []);

  const deliveredCount = colis.filter((c) => c.statut === 'livre').length;
  const inTransitCount = colis.filter((c) => c.statut === 'en_transit' || c.statut === 'en_cours_livraison').length;

  const kpis = [
    {
      label: 'Total Colis',
      count: colis.length,
      to: '/admin/colis',
      icon: Package,
      sub: `${inTransitCount} in transit`,
      tone: 'bg-blue-50 text-blue-600 border-blue-100',
    },
    {
      label: 'Livrés',
      count: deliveredCount,
      to: '/admin/colis',
      icon: Package,
      sub: 'Successfully delivered',
      tone: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Zones',
      count: zones.length,
      to: '/admin/zones',
      icon: MapPin,
      sub: 'Coverage sectors',
      tone: 'bg-slate-100 text-slate-600 border-slate-200',
    },
    {
      label: 'Livreurs',
      count: livreurs.length,
      to: '/admin/livreurs',
      icon: Truck,
      sub: `${livreurs.filter((l) => l.disponible !== false).length} available`,
      tone: 'bg-amber-50 text-amber-600 border-amber-100',
    },
    {
      label: 'Destinataires',
      count: destinataires.length,
      to: '/admin/destinataires',
      icon: Users,
      sub: 'Registered recipients',
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
  ];

  const recentColis = colis.slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-1.5">Operations</p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Overview</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time visibility across parcels, zones, couriers, and recipients.
          </p>
        </div>
        <Link
          to="/admin/colis"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-colors"
        >
          <span>Manage colis</span>
          <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
        </Link>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{kpi.label}</p>
                  {loading ? (
                    <div className="h-9 w-16 rounded-md bg-slate-100 animate-pulse mt-3" />
                  ) : (
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 font-mono">{kpi.count}</p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">{kpi.sub}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${kpi.tone}`}>
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent parcels</h2>
            <p className="text-xs text-slate-500 mt-0.5">Latest shipments across the network</p>
          </div>
          <Link
            to="/admin/colis"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            View all
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50/80">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-semibold">ID</th>
                <th className="px-5 py-3 font-semibold">Tracking</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Priority</th>
                <th className="px-5 py-3 font-semibold">Destination</th>
                <th className="px-5 py-3 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <TableSkeleton rows={6} cols={6} />
              ) : recentColis.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="No parcels yet"
                      description="Parcels created by clients or admins will appear here."
                    />
                  </td>
                </tr>
              ) : (
                recentColis.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">#{item.id}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-900">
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
                      <StatusPill value={item.priorite || 'normale'} variant="priority" />
                    </td>
                    <td className="px-5 py-3 text-slate-600 max-w-xs truncate">
                      {item.adresse_livraison || item.adresse || '—'}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {formatTimestamp(item.created_at || item.date_creation)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
