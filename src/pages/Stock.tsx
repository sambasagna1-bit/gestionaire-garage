import { useState } from 'react';
import { Package, Plus, Search, AlertTriangle, MapPin } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { EUR } from '../utils';
import type { StockItem } from '../types';

export function StockPage() {
  const { data, setData, toast } = useApp();
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [showAdd, setShowAdd] = useState(false);

  const cats = Array.from(new Set(data.stockData.map((s) => s.cat)));
  const filtered = data.stockData
    .filter((s) => filterCat === 'all' || s.cat === filterCat)
    .filter((s) => s.nom.toLowerCase().includes(search.toLowerCase()) || s.ref.toLowerCase().includes(search.toLowerCase()));

  const totalValue = data.stockData.reduce((s, st) => s + st.qty * st.pu, 0);
  const lowCount = data.stockData.filter((s) => s.qty <= s.min).length;

  const adjust = (id: number, delta: number) => {
    setData((prev) => ({ ...prev, stockData: prev.stockData.map((s) => s.id === id ? { ...s, qty: Math.max(0, s.qty + delta) } : s) }));
  };

  const del = (id: number) => {
    setData((prev) => ({ ...prev, stockData: prev.stockData.filter((s) => s.id !== id) }));
    toast('Pièce supprimée', 'info');
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        <Card style={{ padding: 16 }}><div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>Références</div><div className="cond" style={{ fontSize: 26, fontWeight: 700 }}>{data.stockData.length}</div></Card>
        <Card style={{ padding: 16 }}><div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>Valeur stock</div><div className="cond" style={{ fontSize: 26, fontWeight: 700, color: 'var(--green)' }}>{EUR(totalValue)}</div></Card>
        <Card style={{ padding: 16 }}><div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>Stock critique</div><div className="cond" style={{ fontSize: 26, fontWeight: 700, color: lowCount > 0 ? 'var(--red)' : 'var(--green)' }}>{lowCount}</div></Card>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher une pièce..." style={{ width: '100%', padding: '10px 14px 10px 40px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', outline: 'none' }} />
        </div>
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} style={{ padding: '10px 14px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', cursor: 'pointer' }}>
          <option value="all">Toutes catégories</option>
          {cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Ajouter pièce</Btn>
      </div>

      {filtered.length === 0 ? (
        <Card><Empty icon={<Package size={40} />} title="Aucune pièce" subtitle="Ajoutez des pièces au stock." /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
          {filtered.map((s, i) => {
            const low = s.qty <= s.min;
            return (
              <Card key={s.id} style={{ animation: `fadeInUp 0.4s ${i * 0.04}s both`, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 9, background: low ? 'var(--red-dim)' : 'var(--ink-3)', color: low ? 'var(--red)' : 'var(--text-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {low ? <AlertTriangle size={17} /> : <Package size={17} />}
                  </div>
                  {low && <Badge color="var(--red)" bg="var(--red-dim)">Critique</Badge>}
                </div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 2 }}>{s.ref}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 8, minHeight: 36 }}>{s.nom}</div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-3)', marginBottom: 12 }}>
                  <span>{s.cat}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><MapPin size={10} /> {s.empl}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--ink)', borderRadius: 8, marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-3)' }}>Quantité</div>
                    <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: low ? 'var(--red)' : 'var(--text)' }}>{s.qty}<span style={{ fontSize: 11, color: 'var(--text-3)' }}> / min {s.min}</span></div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => adjust(s.id, -1)} style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--ink-3)', color: 'var(--text-2)', fontWeight: 700, fontSize: 16 }}>−</button>
                    <button onClick={() => adjust(s.id, 1)} style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--amber-dim)', color: 'var(--amber)', fontWeight: 700, fontSize: 16 }}>+</button>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{s.fourn}</span>
                  <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: 'var(--green)' }}>{EUR(s.pu)}</span>
                </div>
                <button onClick={() => del(s.id)} style={{ width: '100%', marginTop: 10, fontSize: 11, color: 'var(--red)', padding: '6px' }}>Supprimer</button>
              </Card>
            );
          })}
        </div>
      )}
      <AddStockModal open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  );
}

function AddStockModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({ ref: '', nom: '', cat: 'Lubrifiants', qty: '1', min: '1', fourn: '', pu: '0', empl: '' });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.ref || !form.nom) { toast('Référence et nom requis', 'error'); return; }
    const s: StockItem = {
      id: Date.now(),
      ref: form.ref, nom: form.nom, cat: form.cat,
      qty: Number(form.qty) || 0, min: Number(form.min) || 1,
      fourn: form.fourn || '—', pu: Number(form.pu) || 0, empl: form.empl || '—',
    };
    setData((prev) => ({ ...prev, stockData: [s, ...prev.stockData] }));
    toast('Pièce ajoutée au stock');
    onClose();
    setForm({ ref: '', nom: '', cat: 'Lubrifiants', qty: '1', min: '1', fourn: '', pu: '0', empl: '' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle pièce" subtitle="Ajouter une référence au stock" icon={<Package size={18} />} wide footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Ajouter</Btn></>}>
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Référence" value={form.ref} onChange={(v) => set('ref', v)} required mono />
        <Input label="Nom" value={form.nom} onChange={(v) => set('nom', v)} required style={{ gridColumn: '1 / -1' }} />
        <Select label="Catégorie" value={form.cat} onChange={(v) => set('cat', v)} options={['Lubrifiants', 'Filtres', 'Freinage', 'Distribution', 'Allumage', 'Électricité', 'Divers'].map((c) => ({ value: c, label: c }))} />
        <Input label="Fournisseur" value={form.fourn} onChange={(v) => set('fourn', v)} />
        <Input label="Quantité" value={form.qty} onChange={(v) => set('qty', v)} type="number" mono />
        <Input label="Seuil minimum" value={form.min} onChange={(v) => set('min', v)} type="number" mono />
        <Input label="Prix unitaire (€)" value={form.pu} onChange={(v) => set('pu', v)} type="number" mono />
        <Input label="Emplacement" value={form.empl} onChange={(v) => set('empl', v)} placeholder="Ex: A1-01" mono />
      </div>
    </Modal>
  );
}
