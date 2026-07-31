import { useState, useMemo } from 'react';
import { Stethoscope, Plus, Search, AlertCircle, Code2, ScanLine, Package, MapPin } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Textarea, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { QRScanner } from '../components/QRScanner';
import { statutColor, statutBg, formatDate, suggestPartsForDiagnostic, recalcVehiculeProgress, EUR } from '../utils';
import type { Diagnostic } from '../types';

const GRAVITY = ['Critique — immobilisé', 'Élevée — à traiter rapidement', 'Modérée — à planifier', 'Faible — surveiller'];

export function DiagnosticPage() {
  const { data, setData, toast, activeTech } = useApp();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const isAdmin = activeTech?.type === 'admin';

  const scoped = isAdmin ? data.diagnostics : data.diagnostics.filter((d) => d.tech === activeTech?.nom);
  const filtered = scoped.filter(
    (d) =>
      d.immat.toLowerCase().includes(search.toLowerCase()) ||
      d.codes.toLowerCase().includes(search.toLowerCase()) ||
      d.model.toLowerCase().includes(search.toLowerCase())
  );

  const del = (id: number) => {
    const target = data.diagnostics.find((d) => d.id === id);
    setData((prev) => {
      const next = { ...prev, diagnostics: prev.diagnostics.filter((d) => d.id !== id) };
      return target ? recalcVehiculeProgress(next, target.immat) : next;
    });
    toast('Diagnostic supprimé', 'info');
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par immat, code OBD, modèle..."
            style={{ width: '100%', padding: '10px 14px 10px 40px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', outline: 'none' }}
          />
        </div>
        <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>{isAdmin ? 'Nouveau diagnostic' : 'Saisir mon diagnostic'}</Btn>
      </div>

      {filtered.length === 0 ? (
        <Card><Empty icon={<Stethoscope size={40} />} title="Aucun diagnostic" subtitle={isAdmin ? 'Enregistrez un nouveau diagnostic OBD.' : 'Aucun diagnostic à votre nom.'} action={isAdmin && <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Ajouter</Btn>} /></Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((d, i) => (
            <Card key={d.id} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ width: 44, height: 44, borderRadius: 11, background: statutBg(d.gravite), color: statutColor(d.gravite), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Stethoscope size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: 'var(--strong)' }}>{d.immat}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{d.model}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    {d.codes.split(',').map((c) => (
                      <span key={c} className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, background: 'var(--red-dim)', color: 'var(--red)', fontSize: 11, fontWeight: 700 }}>
                        <Code2 size={11} /> {c.trim()}
                      </span>
                    ))}
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '0 0 8px' }}>{d.note}</p>
                  <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-3)', flexWrap: 'wrap', marginBottom: 8 }}>
                    <span>Systèmes: {d.systemes}</span>
                    <span>Tech: {d.tech}</span>
                    <span>{formatDate(d.date)}</span>
                  </div>
                  <SuggestedParts codes={d.codes} systemes={d.systemes} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                  <Badge color={statutColor(d.gravite)} bg={statutBg(d.gravite)}>{d.gravite.split('—')[0]}</Badge>
                  {isAdmin && <Btn variant="subtle" size="sm" onClick={() => del(d.id)} style={{ color: 'var(--red)' }}>Supprimer</Btn>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <AddDiagModal open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  );
}

function AddDiagModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast, activeTech } = useApp();
  const isAdmin = activeTech?.type === 'admin';
  const [form, setForm] = useState({
    immat: data.vehicules[0]?.immat || '', codes: '', systemes: '', gravite: GRAVITY[1], tech: activeTech?.nom || '', note: '',
  });
  const [showScanner, setShowScanner] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const veh = data.vehicules.find((v) => v.immat === form.immat);

  const handleScan = (decoded: string) => {
    setShowScanner(false);
    const code = decoded.trim().toUpperCase();
    const match = data.vehicules.find((v) => v.immat.toUpperCase() === code || v.chassis.toUpperCase() === code);
    if (match) {
      setForm((f) => ({ ...f, immat: match.immat }));
      toast(`Véhicule scanné : ${match.immat} — ${match.model}`);
    } else {
      toast(`Aucun véhicule trouvé pour "${decoded}". Enregistrez d'abord son entrée dans Flux.`, 'error');
    }
  };

  const submit = () => {
    if (!form.immat || !form.codes) { toast('Immat et codes requis', 'error'); return; }
    const d: Diagnostic = {
      id: Date.now(),
      immat: form.immat,
      model: veh?.model || '—',
      codes: form.codes,
      systemes: form.systemes,
      gravite: form.gravite,
      tech: form.tech,
      date: new Date().toISOString().slice(0, 10),
      note: form.note,
    };
    setData((prev) => recalcVehiculeProgress({
      ...prev,
      diagnostics: [d, ...prev.diagnostics],
      vehicules: prev.vehicules.map((v) => v.immat === form.immat ? { ...v, obd_codes: form.codes.split(',').map((c) => c.trim()) } : v),
    }, form.immat));
    toast('Diagnostic enregistré');
    onClose();
    setForm({ immat: data.vehicules[0]?.immat || '', codes: '', systemes: '', gravite: GRAVITY[1], tech: activeTech?.nom || '', note: '' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouveau diagnostic" subtitle="Scanner le véhicule, relever les codes OBD et identifier les pièces" icon={<Stethoscope size={18} />} footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Enregistrer</Btn></>}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--amber-dim)', border: '1px solid var(--amber)', borderRadius: 12, marginBottom: 16, cursor: 'pointer' }}
        onClick={() => setShowScanner(true)}
      >
        <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--amber)', color: '#1a1206', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <ScanLine size={18} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Scanner le véhicule</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Scannez le QR / plaque du véhicule pour le sélectionner directement</div>
        </div>
        <span style={{ fontSize: 11, color: 'var(--amber)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Scanner →</span>
      </div>
      <Select label="Véhicule" value={form.immat} onChange={(v) => set('immat', v)} options={data.vehicules.map((v) => ({ value: v.immat, label: `${v.immat} — ${v.model}` }))} required />
      <Input label="Codes OBD" value={form.codes} onChange={(v) => set('codes', v)} placeholder="Ex: P0300, P0302" required mono />
      <Input label="Systèmes concernés" value={form.systemes} onChange={(v) => set('systemes', v)} placeholder="Ex: Moteur, Injection" />
      <Select label="Gravité" value={form.gravite} onChange={(v) => set('gravite', v)} options={GRAVITY.map((g) => ({ value: g, label: g }))} />
      {isAdmin ? (
        <Select label="Technicien" value={form.tech} onChange={(v) => set('tech', v)} options={data.techniciens.map((t) => ({ value: t.nom, label: t.nom }))} />
      ) : (
        <Input label="Technicien" value={form.tech} onChange={() => {}} disabled />
      )}
      <Textarea label="Note / analyse" value={form.note} onChange={(v) => set('note', v)} rows={3} />
      <SuggestedParts codes={form.codes} systemes={form.systemes} />
      {showScanner && <QRScanner onScan={handleScan} onClose={() => setShowScanner(false)} title="Scanner le véhicule" subtitle="Pointez la caméra vers le QR du véhicule, ou saisissez l'immatriculation" />}
    </Modal>
  );
}

function SuggestedParts({ codes, systemes }: { codes: string; systemes: string }) {
  const { data } = useApp();
  const suggestions = useMemo(() => suggestPartsForDiagnostic(codes, systemes, data.stockData), [codes, systemes, data.stockData]);

  if (!codes.trim() || suggestions.length === 0) return null;

  return (
    <div style={{ marginTop: 4, padding: 14, background: 'var(--ink)', borderRadius: 10, border: '1px solid var(--wire)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>
        <Package size={13} /> Pièces suggérées d'après les codes
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {suggestions.slice(0, 5).map((s) => (
          <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
            <span style={{ flex: 1, color: 'var(--text)' }}>{s.nom}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-3)', fontSize: 11 }}><MapPin size={11} />{s.empl}</span>
            <Badge color={s.qty === 0 ? 'var(--red)' : s.qty <= s.min ? 'var(--amber)' : 'var(--green)'} bg={s.qty === 0 ? 'var(--red-dim)' : s.qty <= s.min ? 'var(--amber-dim)' : 'var(--green-dim)'}>
              {s.qty === 0 ? 'Rupture' : `${s.qty} en stock`}
            </Badge>
            <span className="mono" style={{ color: 'var(--text-3)', minWidth: 50, textAlign: 'right' }}>{EUR(s.pu)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
