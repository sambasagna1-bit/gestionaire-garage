import { useState } from 'react';
import { FileText, Plus, Download, Search, Euro } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Textarea, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { EUR, formatDate, TODAY } from '../utils';
import { generateDevisPDF } from '../utils/pdf';
import { statutColor, statutBg } from '../utils';
import type { Devis } from '../types';

export function DevisPage() {
  const { data, setData, toast } = useApp();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = data.devisData.filter(
    (d) =>
      d.id.toLowerCase().includes(search.toLowerCase()) ||
      d.client.toLowerCase().includes(search.toLowerCase()) ||
      d.immat.toLowerCase().includes(search.toLowerCase())
  );

  const total = filtered.reduce((s, d) => s + d.mo + d.pieces, 0);
  const paid = filtered.filter((d) => d.statut === 'Payé').reduce((s, d) => s + d.mo + d.pieces, 0);
  const pending = total - paid;

  const updateStatut = (id: string, statut: string) => {
    setData((prev) => ({
      ...prev,
      devisData: prev.devisData.map((d) => d.id === id ? { ...d, statut, paiement: statut === 'Payé' ? 'Payé' : d.paiement } : d),
    }));
    toast('Statut mis à jour');
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        <Card style={{ padding: 16 }}><div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>Total devis</div><div className="cond" style={{ fontSize: 26, fontWeight: 700, color: 'var(--strong)' }}>{EUR(total)}</div></Card>
        <Card style={{ padding: 16 }}><div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>Encaissé</div><div className="cond" style={{ fontSize: 26, fontWeight: 700, color: 'var(--green)' }}>{EUR(paid)}</div></Card>
        <Card style={{ padding: 16 }}><div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>En attente</div><div className="cond" style={{ fontSize: 26, fontWeight: 700, color: 'var(--amber)' }}>{EUR(pending)}</div></Card>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, position: 'relative', minWidth: 200 }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un devis..." style={{ width: '100%', padding: '10px 14px 10px 40px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', outline: 'none' }} />
        </div>
        <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Nouveau devis</Btn>
      </div>

      {filtered.length === 0 ? (
        <Card><Empty icon={<FileText size={40} />} title="Aucun devis" subtitle="Créez votre premier devis." /></Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((d, i) => {
            const veh = data.vehicules.find((v) => v.immat === d.immat);
            const totalD = d.mo + d.pieces;
            return (
              <Card key={d.id} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 11, background: statutBg(d.statut), color: statutColor(d.statut), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <FileText size={20} />
                  </div>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: 'var(--strong)' }}>{d.id}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{d.client} — {d.immat}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{d.ops}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="cond" style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{EUR(totalD)}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-3)' }}>{formatDate(d.date)}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
                    <Badge color={statutColor(d.statut)} bg={statutBg(d.statut)}>{d.statut}</Badge>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {d.statut !== 'Payé' && (
                        <Btn size="sm" variant="subtle" onClick={() => updateStatut(d.id, 'Payé')} style={{ fontSize: 11 }}>Marquer payé</Btn>
                      )}
                      <Btn size="sm" variant="ghost" icon={<Download size={13} />} onClick={() => generateDevisPDF(d, veh)}>PDF</Btn>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <AddDevisModal open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  );
}

function AddDevisModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({ client: '', immat: '', ops: '', mo: '0', pieces: '0' });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const veh = data.vehicules.find((v) => v.immat === form.immat);

  const submit = () => {
    if (!form.client || !form.immat || !form.ops) { toast('Client, véhicule et opérations requis', 'error'); return; }
    const num = data.devisData.length + 1;
    const d: Devis = {
      id: `DV-2026-${String(num).padStart(3, '0')}`,
      client: form.client, immat: form.immat, ops: form.ops,
      mo: Number(form.mo) || 0, pieces: Number(form.pieces) || 0,
      statut: 'Envoyé', paiement: 'En attente', date: TODAY(),
    };
    setData((prev) => ({ ...prev, devisData: [d, ...prev.devisData] }));
    toast('Devis créé');
    onClose();
    setForm({ client: '', immat: '', ops: '', mo: '0', pieces: '0' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouveau devis" subtitle="Créer une estimation" icon={<FileText size={18} />} wide footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Créer</Btn></>}>
      <Select label="Véhicule" value={form.immat} onChange={(v) => { set('immat', v); const veh = data.vehicules.find((x) => x.immat === v); if (veh) set('client', veh.client); }} options={[{ value: '', label: '— Sélectionner —' }, ...data.vehicules.map((v) => ({ value: v.immat, label: `${v.immat} — ${v.model}` }))]} required />
      <Input label="Client" value={form.client} onChange={(v) => set('client', v)} required />
      <Textarea label="Opérations" value={form.ops} onChange={(v) => set('ops', v)} placeholder="Séparez par des virgules..." rows={3} />
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Main d'œuvre (€)" value={form.mo} onChange={(v) => set('mo', v)} type="number" mono />
        <Input label="Pièces (€)" value={form.pieces} onChange={(v) => set('pieces', v)} type="number" mono />
      </div>
    </Modal>
  );
}
