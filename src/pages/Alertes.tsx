import { Bell, AlertTriangle, Clock, Package, Wrench, Calendar } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Empty } from '../components/ui';
import { statutColor, statutBg, formatDateShort } from '../utils';

export function AlertesPage() {
  const { data, setPage } = useApp();
  const today = new Date().toISOString().slice(0, 10);

  const alerts: { id: string; type: 'urgent' | 'stock' | 'echeance' | 'task'; title: string; subtitle: string; action?: () => void }[] = [];

  data.vehicules.filter((v) => v.statut !== 'Sorti' && v.prio === 'Urgent').forEach((v) => {
    alerts.push({ id: `u-${v.id}`, type: 'urgent', title: `${v.model} — ${v.immat}`, subtitle: `Urgent — échéance ${formatDateShort(v.delai)}`, action: () => setPage('flux') });
  });

  data.stockData.filter((s) => s.qty <= s.min).forEach((s) => {
    alerts.push({ id: `s-${s.id}`, type: 'stock', title: s.nom, subtitle: `Stock critique: ${s.qty}/${s.min} — Réapprochez`, action: () => setPage('stock') });
  });

  data.vehicules.filter((v) => v.statut !== 'Sorti' && v.delai < today).forEach((v) => {
    alerts.push({ id: `e-${v.id}`, type: 'echeance', title: `${v.model} — ${v.immat}`, subtitle: `Échéance dépassée depuis le ${formatDateShort(v.delai)}`, action: () => setPage('flux') });
  });

  data.taches.filter((t) => t.statut !== 'Terminée' && t.echeance <= today).forEach((t) => {
    alerts.push({ id: `t-${t.id}`, type: 'task', title: t.titre, subtitle: `Tâche à échéance ${formatDateShort(t.echeance)}`, action: () => setPage('taches') });
  });

  const typeMeta = {
    urgent: { icon: <AlertTriangle size={18} />, color: 'var(--red)', bg: 'var(--red-dim)', label: 'Urgent' },
    stock: { icon: <Package size={18} />, color: 'var(--amber)', bg: 'var(--amber-dim)', label: 'Stock' },
    echeance: { icon: <Clock size={18} />, color: 'var(--cyan)', bg: 'var(--cyan-dim)', label: 'Échéance' },
    task: { icon: <Wrench size={18} />, color: 'var(--blue)', bg: 'var(--blue-dim)', label: 'Tâche' },
  };

  const sorted = [...alerts].sort((a, b) => {
    const order = { urgent: 0, echeance: 1, stock: 2, task: 3 };
    return order[a.type] - order[b.type];
  });

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: alerts.length > 0 ? 'var(--red-dim)' : 'var(--green-dim)', color: alerts.length > 0 ? 'var(--red)' : 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Bell size={18} />
        </div>
        <div>
          <div className="cond" style={{ fontSize: 20, fontWeight: 700 }}>{alerts.length} alerte(s)</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{alerts.filter((a) => a.type === 'urgent').length} urgentes, {alerts.filter((a) => a.type === 'stock').length} stock, {alerts.filter((a) => a.type === 'echeance').length} échéances</div>
        </div>
      </Card>

      {sorted.length === 0 ? (
        <Card><Empty icon={<Bell size={40} />} title="Aucune alerte" subtitle="Tout est sous contrôle." /></Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sorted.map((a, i) => {
            const meta = typeMeta[a.type];
            return (
              <Card key={a.id} hover onClick={a.action} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both`, padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: meta.bg, color: meta.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {meta.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{a.subtitle}</div>
                </div>
                <Badge color={meta.color} bg={meta.bg}>{meta.label}</Badge>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
