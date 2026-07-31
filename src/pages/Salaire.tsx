import { useState, useMemo } from 'react';
import { Wallet, Download, Calendar, TrendingUp, Euro, Settings, Wrench, Clock } from 'lucide-react';
import { useApp } from '../store';
import { Card, Btn, Select, StatTile, Badge, Input } from '../components/ui';
import { Modal } from '../components/Modal';
import { EUR, calcHours, formatDate } from '../utils';
import { generateSalaryPDF } from '../utils/pdf';
import type { SalaryPeriodEntry } from '../types';

export function SalairePage() {
  const { data, setData, toast, activeTech } = useApp();
  const now = new Date();
  const [period, setPeriod] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);

  const periods = useMemo(() => {
    const arr: { value: string; label: string }[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      arr.push({ value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' }) });
    }
    return arr;
  }, []);

  const [showSettings, setShowSettings] = useState(false);

  // Le salaire est lié à la performance : en plus des heures de présence (pointage),
  // chaque technicien touche une prime calculée sur les heures d'intervention réellement
  // réalisées sur les véhicules (champ "temps" des interventions), ce qui relie
  // directement la performance/productivité au salaire.
  const techData = data.techniciens.map((tech) => {
    const pointages = data.pointages.filter((p) => p.techId === tech.id && p.date.startsWith(period));
    const hours = pointages.reduce((s, p) => s + calcHours(p), 0);
    const overtime = Math.max(0, hours - data.salarySettings.overtimeThreshold * 4);
    const rate = data.salarySettings.techRates[tech.id] ?? data.salarySettings.baseRate;
    const overtimeRate = rate * data.salarySettings.overtimeMultiplier;
    const regularHours = hours - overtime;
    const baseGross = regularHours * rate + overtime * overtimeRate;

    const interventions = data.interventions.filter((i) => i.tech === tech.nom && i.date.startsWith(period));
    const interventionHours = interventions.reduce((s, i) => s + i.temps, 0);
    const interventionRevenue = interventions.reduce((s, i) => s + i.total, 0);
    const prime = interventionHours * data.salarySettings.performanceBonusRate;
    const efficiency = hours > 0 ? Math.min(150, (interventionHours / hours) * 100) : 0;

    const gross = baseGross + prime;
    const net = gross * 0.87;
    return { tech, hours, overtime, gross, net, rate, pointages, interventionHours, interventionRevenue, prime, baseGross, efficiency };
  });

  const totalGross = techData.reduce((s, t) => s + t.gross, 0);
  const totalNet = techData.reduce((s, t) => s + t.net, 0);
  const totalHours = techData.reduce((s, t) => s + t.hours, 0);
  const totalPrime = techData.reduce((s, t) => s + t.prime, 0);

  const lock = () => {
    const history: Record<number, SalaryPeriodEntry> = {};
    techData.forEach((t) => {
      history[t.tech.id] = { status: 'Verrouillé', gross: t.gross, hours: t.hours, overtimeHours: t.overtime, interventionHours: t.interventionHours, prime: t.prime };
    });
    setData((prev) => ({
      ...prev,
      salaryHistory: { ...prev.salaryHistory, [period]: history },
    }));
    toast(`Salaires de ${periods.find((p) => p.value === period)?.label} verrouillés`);
  };

  const isLocked = !!data.salaryHistory[period];
  const isAdmin = activeTech?.type === 'admin';

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 200 }}>
          <Calendar size={16} style={{ color: 'var(--text-3)' }} />
          <select value={period} onChange={(e) => setPeriod(e.target.value)} style={{ flex: 1, padding: '10px 14px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', cursor: 'pointer' }}>
            {periods.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </div>
        {isAdmin && <Btn variant="ghost" icon={<Settings size={16} />} onClick={() => setShowSettings(true)}>Paramètres</Btn>}
        {isLocked && <Badge color="var(--green)" bg="var(--green-dim)">Verrouillé</Badge>}
        {!isLocked && isAdmin && <Btn onClick={lock} icon={<Wallet size={16} />}>Verrouiller la période</Btn>}
      </div>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        <StatTile label="Masse salariale brute" value={EUR(totalGross)} icon={<Euro size={16} />} color="var(--amber)" />
        <StatTile label="Net total" value={EUR(totalNet)} icon={<Wallet size={16} />} color="var(--green)" />
        <StatTile label="Heures de présence" value={`${totalHours.toFixed(0)}h`} icon={<TrendingUp size={16} />} color="var(--blue)" />
        <StatTile label="Prime performance" value={EUR(totalPrime)} icon={<Wrench size={16} />} color="var(--purple)" />
      </div>

      <div style={{ padding: '10px 14px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 12, color: 'var(--text-3)' }}>
        Le salaire brut combine le taux horaire sur les heures de présence et une <strong style={{ color: 'var(--text-2)' }}>prime de performance</strong> calculée sur les heures d'intervention effectivement réalisées par chaque technicien ({EUR(data.salarySettings.performanceBonusRate)}/h d'intervention).
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {techData.map((t, i) => (
          <Card key={t.tech.id} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ width: 46, height: 46, borderRadius: 11, background: 'var(--amber-dim)', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                {t.tech.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
              </div>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{t.tech.nom}</div>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{t.tech.role}</div>
              </div>
              <div className="resp-flex-wrap hide-sm" style={{ display: 'flex', gap: 20, fontSize: 12 }}>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Présence</div><div className="mono" style={{ fontWeight: 700 }}>{t.hours.toFixed(1)}h</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>H.Sup</div><div className="mono" style={{ fontWeight: 700, color: 'var(--amber)' }}>{t.overtime.toFixed(1)}h</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Interventions</div><div className="mono" style={{ fontWeight: 700, color: 'var(--purple)' }}>{t.interventionHours.toFixed(1)}h</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Prime</div><div className="mono" style={{ fontWeight: 700, color: 'var(--purple)' }}>{EUR(t.prime)}</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Brut</div><div className="mono" style={{ fontWeight: 700, color: 'var(--green)' }}>{EUR(t.gross)}</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase' }}>Net</div><div className="mono" style={{ fontWeight: 700, color: 'var(--strong)', fontSize: 15 }}>{EUR(t.net)}</div></div>
              </div>
              <Btn size="sm" variant="ghost" icon={<Download size={14} />} onClick={() => generateSalaryPDF(t.tech, period, t.pointages, t.gross, t.hours, t.overtime, t.rate, t.interventionHours, t.prime)}>PDF</Btn>
            </div>
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-3)' }}>
              <Wrench size={12} />
              {t.interventionHours > 0
                ? `${t.interventionHours.toFixed(1)}h d'intervention réalisées pour ${EUR(t.interventionRevenue)} de revenus généré${t.interventionRevenue > 1 ? 's' : ''} — efficacité ${t.efficiency.toFixed(0)}%`
                : "Aucune intervention enregistrée sur cette période"}
            </div>
          </Card>
        ))}
      </div>

      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
}

function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const s = data.salarySettings;
  const [baseRate, setBaseRate] = useState(String(s.baseRate));
  const [overtimeThreshold, setOvertimeThreshold] = useState(String(s.overtimeThreshold));
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(String(s.overtimeMultiplier));
  const [performanceBonusRate, setPerformanceBonusRate] = useState(String(s.performanceBonusRate));
  const [techRates, setTechRates] = useState<Record<number, string>>(
    Object.fromEntries(data.techniciens.map((t) => [t.id, String(s.techRates[t.id] ?? '')]))
  );

  const submit = () => {
    const parsedRates: Record<number, number> = {};
    Object.entries(techRates).forEach(([id, v]) => {
      if (v.trim() !== '') parsedRates[Number(id)] = Number(v);
    });
    setData((prev) => ({
      ...prev,
      salarySettings: {
        baseRate: Number(baseRate) || prev.salarySettings.baseRate,
        overtimeThreshold: Number(overtimeThreshold) || prev.salarySettings.overtimeThreshold,
        overtimeMultiplier: Number(overtimeMultiplier) || prev.salarySettings.overtimeMultiplier,
        performanceBonusRate: Number(performanceBonusRate) || 0,
        techRates: parsedRates,
      },
    }));
    toast('Paramètres de salaire mis à jour');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Paramètres de salaire" subtitle="Taux horaires et prime de performance liée aux interventions" icon={<Settings size={18} />} wide footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Enregistrer</Btn></>}>
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Taux horaire de base (€/h)" value={baseRate} onChange={setBaseRate} type="number" mono />
        <Input label="Prime performance (€/h d'intervention)" value={performanceBonusRate} onChange={setPerformanceBonusRate} type="number" mono />
        <Input label="Seuil heures sup. (h/semaine)" value={overtimeThreshold} onChange={setOvertimeThreshold} type="number" mono />
        <Input label="Multiplicateur heures sup." value={overtimeMultiplier} onChange={setOvertimeMultiplier} type="number" mono />
      </div>
      <div style={{ padding: '10px 14px', background: 'var(--ink)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 11, color: 'var(--text-3)', marginBottom: 16 }}>
        La prime de performance récompense les heures réellement passées sur des interventions (champ "Temps" enregistré à chaque intervention), en plus du taux horaire de présence.
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>Taux horaire individuel (optionnel)</div>
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        {data.techniciens.map((t) => (
          <Input
            key={t.id}
            label={t.nom}
            value={techRates[t.id] ?? ''}
            onChange={(v) => setTechRates((r) => ({ ...r, [t.id]: v }))}
            type="number"
            mono
            placeholder={`Défaut: ${EUR(s.baseRate)}`}
          />
        ))}
      </div>
    </Modal>
  );
}
