import { useState } from 'react';
import { Wrench, Plus, Search, Clock, Euro } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { EUR, formatDate, recalcVehiculeProgress } from '../utils';
import type { Intervention } from '../types';

export function InterventionsPage() {
  const { data, setData, toast, activeTech } = useApp();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const isAdmin = activeTech?.type === 'admin';

  const scoped = isAdmin ? data.interventions : data.interventions.filter((i) => i.tech === activeTech?.nom);
  const filtered = scoped.filter(
    (i) =>
      i.immat.toLowerCase().includes(search.toLowerCase()) ||
      i.op.toLowerCase().includes(search.toLowerCase()) ||
      i.tech.toLowerCase().includes(search.toLowerCase())
  );

  const total = filtered.reduce((s, i) => s + i.total, 0);

  const del = (id: number) => {
    const target = data.interventions.find((i) => i.id === id);
    setData((prev) => {
      const next = { ...prev, interventions: prev.interventions.filter((i) => i.id !== id) };
      return target ? recalcVehiculeProgress(next, target.immat) : next;
    });
    toast('Intervention supprimée', 'info');
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..." style={{ width: '100%', padding: '10px 14px 10px 40px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', outline: 'none' }} />
        </div>
        {isAdmin && <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Nouvelle intervention</Btn>}
      </div>

      <Card style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{filtered.length} intervention(s)</span>
        <span className="cond" style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{EUR(total)}</span>
      </Card>

      {filtered.length === 0 ? (
        <Card><Empty icon={<Wrench size={40} />} title="Aucune intervention" subtitle={isAdmin ? 'Enregistrez une nouvelle intervention.' : 'Aucune intervention ne vous a été assignée.'} /></Card>
      ) : (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--wire)' }}>
                  {['Date', 'Véhicule', 'Opération', 'Tech', 'Temps', 'M.O.', 'Pièces', 'Total', ''].map((h) => (
                    <th key={h} style={{ padding: '12px 14px', textAlign: h === 'Total' || h === 'Pièces' || h === 'M.O.' ? 'right' : 'left', fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((i, idx) => (
                  <tr key={i.id} style={{ borderBottom: idx === filtered.length - 1 ? 'none' : '1px solid var(--wire)', transition: 'background 0.15s' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--ink)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>{formatDate(i.date)}</td>
                    <td style={{ padding: '12px 14px' }}><span className="mono" style={{ fontWeight: 600 }}>{i.immat}</span><div style={{ fontSize: 11, color: 'var(--text-3)' }}>{i.model}</div></td>
                    <td style={{ padding: '12px 14px', maxWidth: 200 }}>{i.op}<div style={{ fontSize: 11, color: 'var(--text-3)' }}>{i.pieces}</div></td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>{i.tech}</td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-3)' }}><Clock size={12} />{i.temps}h</span></td>
                    <td className="mono" style={{ padding: '12px 14px', textAlign: 'right' }}>{EUR(i.mo)}</td>
                    <td className="mono" style={{ padding: '12px 14px', textAlign: 'right' }}>{EUR(i.cout_pieces)}</td>
                    <td className="mono" style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: 'var(--green)' }}>{EUR(i.total)}</td>
                    <td style={{ padding: '12px 14px' }}>{isAdmin && <button onClick={() => del(i.id)} style={{ fontSize: 11, color: 'var(--red)' }}>Suppr.</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <AddIntModal open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  );
}

function AddIntModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({ immat: data.vehicules[0]?.immat || '', op: '', pieces: '', temps: '1', tech: data.techniciens[0]?.nom || '', mo: '60', cout_pieces: '0' });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const veh = data.vehicules.find((v) => v.immat === form.immat);

  const submit = () => {
    if (!form.immat || !form.op) { toast('Véhicule et opération requis', 'error'); return; }
    const mo = Number(form.mo) || 0;
    const cp = Number(form.cout_pieces) || 0;
    const i: Intervention = {
      id: Date.now(),
      immat: form.immat,
      model: veh?.model || '—',
      op: form.op,
      pieces: form.pieces || '—',
      temps: Number(form.temps) || 1,
      tech: form.tech,
      date: new Date().toISOString().slice(0, 10),
      mo, cout_pieces: cp, total: mo + cp,
    };
    setData((prev) => recalcVehiculeProgress({ ...prev, interventions: [i, ...prev.interventions] }, form.immat));
    toast('Intervention enregistrée');
    onClose();
    setForm({ immat: data.vehicules[0]?.immat || '', op: '', pieces: '', temps: '1', tech: data.techniciens[0]?.nom || '', mo: '60', cout_pieces: '0' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle intervention" subtitle="Enregistrer une opération réalisée" icon={<Wrench size={18} />} wide footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Enregistrer</Btn></>}>
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Select label="Véhicule" value={form.immat} onChange={(v) => set('immat', v)} options={data.vehicules.map((v) => ({ value: v.immat, label: `${v.immat} — ${v.model}` }))} required />
        <Select label="Technicien" value={form.tech} onChange={(v) => set('tech', v)} options={data.techniciens.map((t) => ({ value: t.nom, label: t.nom }))} />
        <Input label="Opération" value={form.op} onChange={(v) => set('op', v)} required style={{ gridColumn: '1 / -1' }} />
        <Input label="Pièces utilisées" value={form.pieces} onChange={(v) => set('pieces', v)} placeholder="Références, quantités..." />
        <Input label="Temps (h)" value={form.temps} onChange={(v) => set('temps', v)} type="number" mono />
        <Input label="Main d'œuvre (€)" value={form.mo} onChange={(v) => set('mo', v)} type="number" mono />
        <Input label="Coût pièces (€)" value={form.cout_pieces} onChange={(v) => set('cout_pieces', v)} type="number" mono />
      </div>
    </Modal>
  );
}
