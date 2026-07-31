import { useMemo } from 'react';
import {
  CarFront, Wrench, Clock, Euro, TrendingUp, AlertTriangle,
  CheckCircle2, Timer, ArrowRight,
} from 'lucide-react';
import { useApp } from '../store';
import { Card, StatTile, Badge, ProgressBar } from '../components/ui';
import { EUR, activeVehicules, statutColor, statutBg, formatDateShort } from '../utils';
import type { PageId } from '../types';

export function DashboardPage() {
  const { data, setPage } = useApp();
  const active = activeVehicules(data);
  const urgent = active.filter((v) => v.prio === 'Urgent');
  const inProgress = active.filter((v) => v.statut === 'En réparation');
  const done = data.vehicules.filter((v) => v.statut === 'Sorti');
  const todayRevenue = done
    .filter((v) => v.sortie && v.sortie.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((s, v) => s + (v.montant || 0), 0);
  const monthRevenue = done
    .filter((v) => v.sortie && v.sortie.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((s, v) => s + (v.montant || 0), 0);
  const lowStock = data.stockData.filter((s) => s.qty <= s.min);

  const stats = [
    { label: 'Véhicules en atelier', value: active.length, icon: <CarFront size={16} />, color: 'var(--amber)', onClick: () => setPage('flux') },
    { label: 'En réparation', value: inProgress.length, icon: <Wrench size={16} />, color: 'var(--blue)', onClick: () => setPage('flux') },
    { label: 'Interventions du mois', value: data.interventions.length, icon: <Clock size={16} />, color: 'var(--purple)', onClick: () => setPage('interventions') },
    { label: 'Revenus du mois', value: EUR(monthRevenue), icon: <Euro size={16} />, color: 'var(--green)', onClick: () => setPage('finances') },
  ];

  const recent = useMemo(
    () => [...data.vehicules].sort((a, b) => (b.entree || '').localeCompare(a.entree || '')).slice(0, 5),
    [data.vehicules]
  );

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))', gap: 14 }}>
        {stats.map((s, i) => (
          <div key={s.label} style={{ animation: `fadeInUp 0.4s ${i * 0.06}s both` }}>
            <StatTile {...s} />
          </div>
        ))}
      </div>

      <div className="full-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 16 }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
              Activité récente
            </h3>
            <button
              onClick={() => setPage('flux')}
              style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--amber)', fontWeight: 600 }}
            >
              Voir tout <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recent.map((v) => (
              <div
                key={v.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--ink)',
                  border: '1px solid var(--wire)',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--wire-2)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--wire)'; }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9,
                    background: statutBg(v.statut),
                    color: statutColor(v.statut),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CarFront size={17} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {v.model}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>
                    {v.immat} — {v.client}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }} className="hide-sm">
                  <div style={{ width: 80 }}>
                    <ProgressBar value={v.avancement} color={statutColor(v.statut)} height={5} />
                  </div>
                  <Badge color={statutColor(v.statut)} bg={statutBg(v.statut)}>{v.statut}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <AlertTriangle size={18} style={{ color: 'var(--red)' }} />
              <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
                Urgents ({urgent.length})
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {urgent.length === 0 && (
                <p style={{ fontSize: 12, color: 'var(--text-3)', margin: 0 }}>Aucun véhicule urgent.</p>
              )}
              {urgent.map((v) => (
                <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: 'var(--red-dim)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red)', animation: 'pulseDot 2s infinite', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.model}</div>
                    <div className="mono" style={{ fontSize: 10, color: 'var(--text-3)' }}>{v.immat}</div>
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--red)', fontWeight: 600 }}>Échéance {formatDateShort(v.delai)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <TrendingUp size={18} style={{ color: 'var(--green)' }} />
              <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
                Stock critique
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {lowStock.length === 0 && (
                <p style={{ fontSize: 12, color: 'var(--text-3)', margin: 0 }}>Stock suffisant.</p>
              )}
              {lowStock.slice(0, 4).map((s) => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: 'var(--amber-dim)' }}>
                  <AlertTriangle size={14} style={{ color: 'var(--amber)', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.nom}</div>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--amber)', fontWeight: 700 }}>{s.qty}/{s.min}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        <Card hover onClick={() => setPage('pointage')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--green-dim)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div className="cond" style={{ fontSize: 22, fontWeight: 700 }}>{data.pointages.filter((p) => p.statut === 'Présent' && p.date === new Date().toISOString().slice(0, 10)).length}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Présents aujourd'hui</div>
            </div>
          </div>
        </Card>
        <Card hover onClick={() => setPage('taches')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--blue-dim)', color: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Timer size={20} />
            </div>
            <div>
              <div className="cond" style={{ fontSize: 22, fontWeight: 700 }}>{data.taches.filter((t) => t.statut !== 'Terminée').length}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Tâches en cours</div>
            </div>
          </div>
        </Card>
        <Card hover onClick={() => setPage('devis')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--purple-dim)', color: 'var(--purple)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Euro size={20} />
            </div>
            <div>
              <div className="cond" style={{ fontSize: 22, fontWeight: 700 }}>{data.devisData.filter((d) => d.statut !== 'Payé').length}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Devis en attente</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
