import { useState } from 'react';
import { ListChecks, Plus, Flag, Calendar, User, Trash2, Check } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Textarea, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { statutColor, statutBg, formatDateShort, TODAY, recalcVehiculeProgress } from '../utils';
import type { Tache } from '../types';

export function TachesPage() {
  const { data, setData, toast, activeTech } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<'all' | 'À faire' | 'En cours' | 'Terminée'>('all');

  const isAdmin = activeTech?.type === 'admin';
  const scoped = isAdmin ? data.taches : data.taches.filter((t) => t.techId === activeTech?.id);
  const filtered = scoped.filter((t) => filter === 'all' || t.statut === filter);

  const cycle = (id: number) => {
    const target = data.taches.find((t) => t.id === id);
    setData((prev) => {
      const next = {
        ...prev,
        taches: prev.taches.map((t) => {
          if (t.id !== id) return t;
          const nextStatut: Tache['statut'] = t.statut === 'À faire' ? 'En cours' : t.statut === 'En cours' ? 'Terminée' : 'À faire';
          return { ...t, statut: nextStatut };
        }),
      };
      return target?.immat ? recalcVehiculeProgress(next, target.immat) : next;
    });
  };

  const del = (id: number) => {
    const target = data.taches.find((t) => t.id === id);
    setData((prev) => {
      const next = { ...prev, taches: prev.taches.filter((t) => t.id !== id) };
      return target?.immat ? recalcVehiculeProgress(next, target.immat) : next;
    });
    toast('Tâche supprimée', 'info');
  };

  const techName = (id: number) => data.techniciens.find((t) => t.id === id)?.nom || '—';

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 6, flex: 1 }}>
          {(['all', 'À faire', 'En cours', 'Terminée'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                color: filter === f ? 'var(--amber)' : 'var(--text-3)',
                background: filter === f ? 'var(--amber-dim)' : 'var(--ink-2)',
                border: `1px solid ${filter === f ? 'var(--amber)' : 'var(--wire)'}`,
                transition: 'all 0.15s',
              }}
            >
              {f === 'all' ? 'Toutes' : f}
            </button>
          ))}
        </div>
        {isAdmin && <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Nouvelle tâche</Btn>}
      </div>

      {filtered.length === 0 ? (
        <Card><Empty icon={<ListChecks size={40} />} title="Aucune tâche" subtitle={isAdmin ? "Créez une tâche pour l'atelier." : 'Aucune tâche ne vous a été assignée.'} action={isAdmin && <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Créer</Btn>} /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
          {filtered.map((t, i) => (
            <Card key={t.id} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <Badge color={statutColor(t.statut)} bg={statutBg(t.statut)} dot>{t.statut}</Badge>
                <Badge color={statutColor(t.priorite)} bg={statutBg(t.priorite)}>{t.priorite}</Badge>
              </div>
              <h3 className="cond" style={{ fontSize: 17, fontWeight: 600, margin: '0 0 8px', color: 'var(--strong)' }}>{t.titre}</h3>
              <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '0 0 14px' }}>{t.desc}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11, color: 'var(--text-3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><User size={12} /> Assigné à: <strong style={{ color: 'var(--text-2)' }}>{techName(t.techId)}</strong></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={12} /> Échéance: <strong style={{ color: 'var(--text-2)' }}>{formatDateShort(t.echeance)}</strong></div>
                {t.immat && <div className="mono" style={{ fontSize: 11 }}>Véhicule: {t.immat}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--wire)' }}>
                <Btn size="sm" variant="ghost" onClick={() => cycle(t.id)} icon={t.statut === 'Terminée' ? <Check size={14} /> : <ListChecks size={14} />}>
                  {t.statut === 'À faire' ? 'Démarrer' : t.statut === 'En cours' ? 'Terminer' : 'Rouvrir'}
                </Btn>
                {isAdmin && <Btn size="sm" variant="subtle" onClick={() => del(t.id)} icon={<Trash2 size={14} />} style={{ color: 'var(--red)', marginLeft: 'auto' }} />}
              </div>
            </Card>
          ))}
        </div>
      )}
      <AddTacheModal open={showAdd} onClose={() => setShowAdd(false)} />
    </div>
  );
}

function AddTacheModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast, activeTech } = useApp();
  // Une tâche doit obligatoirement concerner un véhicule actuellement présent dans l'atelier.
  const vehiculesAtelier = data.vehicules.filter((v) => v.statut !== 'Sorti');
  const [form, setForm] = useState({ titre: '', immat: vehiculesAtelier[0]?.immat || '', techId: String(data.techniciens[0]?.id || 1), priorite: 'Normale', desc: '', echeance: TODAY() });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.titre) { toast('Titre requis', 'error'); return; }
    if (!form.immat) { toast('Aucun véhicule dans l\'atelier — impossible de créer une tâche.', 'error'); return; }
    const t: Tache = {
      id: data.nextTacheId,
      titre: form.titre,
      immat: form.immat,
      techId: Number(form.techId),
      priorite: form.priorite as Tache['priorite'],
      statut: 'À faire',
      desc: form.desc,
      echeance: form.echeance,
      assignePar: activeTech?.id || 1,
      dateCreation: TODAY(),
    };
    setData((prev) => recalcVehiculeProgress({ ...prev, taches: [t, ...prev.taches], nextTacheId: prev.nextTacheId + 1 }, form.immat));
    toast('Tâche créée');
    onClose();
    setForm({ titre: '', immat: vehiculesAtelier[0]?.immat || '', techId: String(data.techniciens[0]?.id || 1), priorite: 'Normale', desc: '', echeance: TODAY() });
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouvelle tâche" subtitle="Assigner une tâche à un technicien, pour un véhicule présent dans l'atelier" icon={<ListChecks size={18} />} footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit} disabled={!vehiculesAtelier.length}>Créer</Btn></>}>
      <Input label="Titre" value={form.titre} onChange={(v) => set('titre', v)} required />
      {vehiculesAtelier.length > 0 ? (
        <Select
          label="Véhicule (dans l'atelier)"
          value={form.immat}
          onChange={(v) => set('immat', v)}
          required
          options={vehiculesAtelier.map((v) => ({ value: v.immat, label: `${v.immat} — ${v.model} (${v.statut})` }))}
        />
      ) : (
        <div style={{ padding: '10px 14px', background: 'var(--red-dim)', color: 'var(--red)', borderRadius: 10, fontSize: 12, marginBottom: 14 }}>
          Aucun véhicule n'est actuellement dans l'atelier. Une tâche ne peut être créée que pour un véhicule présent.
        </div>
      )}
      <Select label="Technicien" value={form.techId} onChange={(v) => set('techId', v)} options={data.techniciens.map((t) => ({ value: String(t.id), label: t.nom }))} />
      <Select label="Priorité" value={form.priorite} onChange={(v) => set('priorite', v)} options={[{ value: 'Basse', label: 'Basse' }, { value: 'Normale', label: 'Normale' }, { value: 'Haute', label: 'Haute' }]} />
      <Input label="Échéance" value={form.echeance} onChange={(v) => set('echeance', v)} type="date" />
      <Textarea label="Description" value={form.desc} onChange={(v) => set('desc', v)} rows={3} />
    </Modal>
  );
}
