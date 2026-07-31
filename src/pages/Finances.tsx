import { useMemo } from 'react';
import { Euro, TrendingUp, TrendingDown, Wallet, PieChart, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useApp } from '../store';
import { Card, StatTile, ProgressBar, Badge } from '../components/ui';
import { EUR } from '../utils';

export function FinancesPage() {
  const { data } = useApp();

  const sorted = [...data.vehicules].sort((a, b) => (b.sortie || '').localeCompare(a.sortie || ''));
  const monthRevenue = sorted
    .filter((v) => v.sortie && v.sortie.startsWith(new Date().toISOString().slice(0, 7)))
    .reduce((s, v) => s + (v.montant || 0), 0);
  const yearRevenue = sorted
    .filter((v) => v.sortie && v.sortie.startsWith(new Date().toISOString().slice(0, 4)))
    .reduce((s, v) => s + (v.montant || 0), 0);
  const totalIntRevenue = data.interventions.reduce((s, i) => s + i.total, 0);
  const devisPending = data.devisData.filter((d) => d.statut !== 'Payé').reduce((s, d) => s + d.mo + d.pieces, 0);
  const stockValue = data.stockData.reduce((s, st) => s + st.qty * st.pu, 0);
  const estCharges = monthRevenue * 0.6;
  const profit = monthRevenue - estCharges;

  const byType = useMemo(() => {
    const map: Record<string, number> = {};
    sorted.filter((v) => v.sortie && v.montant).forEach((v) => {
      map[v.type] = (map[v.type] || 0) + v.montant;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [sorted]);

  const maxType = byType.length > 0 ? byType[0][1] : 1;

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        <StatTile label="Revenus du mois" value={EUR(monthRevenue)} icon={<TrendingUp size={16} />} color="var(--green)" trend={`Annuel: ${EUR(yearRevenue)}`} />
        <StatTile label="Charges estimées" value={EUR(estCharges)} icon={<TrendingDown size={16} />} color="var(--red)" trend="~60% du CA" />
        <StatTile label="Bénéfice net" value={EUR(profit)} icon={<Wallet size={16} />} color="var(--amber)" />
        <StatTile label="Devis en attente" value={EUR(devisPending)} icon={<Euro size={16} />} color="var(--blue)" />
      </div>

      <div className="full-grid resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <PieChart size={18} style={{ color: 'var(--amber)' }} />
            <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Revenus par type</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {byType.map(([type, amount]) => (
              <div key={type}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-2)', fontWeight: 500 }}>{type}</span>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--green)' }}>{EUR(amount)}</span>
                </div>
                <ProgressBar value={(amount / maxType) * 100} color="var(--green)" height={7} />
              </div>
            ))}
            {byType.length === 0 && <p style={{ fontSize: 12, color: 'var(--text-3)' }}>Aucune donnée.</p>}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Wallet size={18} style={{ color: 'var(--green)' }} />
            <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Valeur du stock</h3>
          </div>
          <div className="cond" style={{ fontSize: 36, fontWeight: 800, color: 'var(--strong)', marginBottom: 8 }}>{EUR(stockValue)}</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 16 }}>{data.stockData.length} références en stock</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.stockData.slice(0, 5).map((s) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: 'var(--ink)' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.nom}</div>
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{s.qty} × {EUR(s.pu)}</span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)' }}>{EUR(s.qty * s.pu)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="cond" style={{ fontSize: 18, fontWeight: 600, margin: '0 0 14px' }}>Dernières sorties facturées</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sorted.filter((v) => v.sortie && v.montant).slice(0, 8).map((v) => (
            <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, background: 'var(--ink)', border: '1px solid var(--wire)' }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--green-dim)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowUpRight size={16} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{v.model}</div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{v.immat} — {v.client}</div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{v.sortie}</span>
              <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: 'var(--green)' }}>{EUR(v.montant)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
