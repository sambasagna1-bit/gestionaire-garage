import { useState } from 'react';
import { Gauge, TrendingUp, Clock, Wrench, Target, Award } from 'lucide-react';
import { useApp } from '../store';
import { Card, StatTile, ProgressBar, Badge } from '../components/ui';
import { calcHours } from '../utils';

export function PerformancePage() {
  const { data } = useApp();
  const [period, setPeriod] = useState(7);

  const techStats = data.techniciens.map((tech) => {
    const pointages = data.pointages.filter((p) => p.techId === tech.id);
    const totalHours = pointages.reduce((s, p) => s + calcHours(p), 0);
    const interventions = data.interventions.filter((i) => i.tech === tech.nom);
    const totalInt = interventions.length;
    const revenue = interventions.reduce((s, i) => s + i.total, 0);
    const presentDays = pointages.filter((p) => p.arrivee).length;
    const avgHours = presentDays > 0 ? totalHours / presentDays : 0;
    const tasksDone = data.taches.filter((t) => t.techId === tech.id && t.statut === 'Terminée').length;
    const efficiency = totalInt > 0 ? Math.min(100, (totalInt / Math.max(1, presentDays)) * 40) : 0;

    return { tech, totalHours, totalInt, revenue, presentDays, avgHours, tasksDone, efficiency };
  });

  const totalRevenue = techStats.reduce((s, t) => s + t.revenue, 0);
  const totalInt = techStats.reduce((s, t) => s + t.totalInt, 0);
  const avgEff = techStats.length > 0 ? techStats.reduce((s, t) => s + t.efficiency, 0) / techStats.length : 0;

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        <StatTile label="Revenus générés" value={new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' }).format(totalRevenue)} icon={<TrendingUp size={16} />} color="var(--green)" />
        <StatTile label="Interventions" value={totalInt} icon={<Wrench size={16} />} color="var(--blue)" />
        <StatTile label="Efficacité moyenne" value={`${avgEff.toFixed(0)}%`} icon={<Target size={16} />} color="var(--amber)" />
        <StatTile label="Techniciens actifs" value={data.techniciens.length} icon={<Gauge size={16} />} color="var(--purple)" />
      </div>

      <Card>
        <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: '0 0 16px' }}>Performance par technicien</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {techStats.sort((a, b) => b.revenue - a.revenue).map((s, i) => (
            <div key={s.tech.id} style={{ padding: 16, background: 'var(--ink)', borderRadius: 12, border: '1px solid var(--wire)', animation: `fadeInUp 0.4s ${i * 0.06}s both` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 11, background: i === 0 ? 'var(--amber-dim)' : 'var(--ink-3)', color: i === 0 ? 'var(--amber)' : 'var(--text-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                  {s.tech.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{s.tech.nom}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{s.tech.role}</div>
                </div>
                {i === 0 && <Badge color="var(--amber)" bg="var(--amber-dim)"><Award size={12} /> Top performer</Badge>}
              </div>
              <div className="resp-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 12 }}>
                <Stat label="Heures" value={`${s.totalHours.toFixed(0)}h`} />
                <Stat label="Interventions" value={String(s.totalInt)} />
                <Stat label="Tâches finies" value={String(s.tasksDone)} />
                <Stat label="Revenus" value={new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(s.revenue)} />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-3)', marginBottom: 4 }}>
                  <span>Efficacité</span>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--amber)' }}>{s.efficiency.toFixed(0)}%</span>
                </div>
                <ProgressBar value={s.efficiency} color="var(--amber)" height={6} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: 10, background: 'var(--ink-2)', borderRadius: 8, border: '1px solid var(--wire)' }}>
      <div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 }}>{label}</div>
      <div className="cond" style={{ fontSize: 17, fontWeight: 700, color: 'var(--strong)' }}>{value}</div>
    </div>
  );
}
