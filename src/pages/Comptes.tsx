import { useState } from 'react';
import { UserCog, Plus, Trash2, ShieldCheck, Wrench, Phone, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import type { Technicien } from '../types';

export function ComptesPage() {
  const { data, setData, toast, activeTech } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [toDelete, setToDelete] = useState<Technicien | null>(null);
  const [toReset, setToReset] = useState<Technicien | null>(null);

  const admins = data.techniciens.filter((t) => t.type === 'admin');

  const requestDelete = (t: Technicien) => {
    if (t.id === activeTech?.id) {
      toast('Vous ne pouvez pas supprimer votre propre compte pendant que vous êtes connecté.', 'error');
      return;
    }
    if (t.type === 'admin' && admins.length <= 1) {
      toast('Impossible de supprimer le dernier compte administrateur.', 'error');
      return;
    }
    setToDelete(t);
  };

  const confirmDelete = () => {
    if (!toDelete) return;
    setData((prev) => ({
      ...prev,
      techniciens: prev.techniciens.filter((t) => t.id !== toDelete.id),
      // On détache le compte des tâches déjà assignées plutôt que de les supprimer.
      taches: prev.taches.filter((t) => t.techId !== toDelete.id),
    }));
    toast(`Compte "${toDelete.nom}" supprimé`, 'info');
    setToDelete(null);
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, flex: 1 }}>
          <Badge color="var(--amber)" bg="var(--amber-dim)">{admins.length} administrateur{admins.length > 1 ? 's' : ''}</Badge>
          <Badge color="var(--text-3)" bg="var(--ink-3)">{data.techniciens.length - admins.length} mécanos</Badge>
        </div>
        <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Ajouter un compte</Btn>
      </div>

      <div style={{ padding: '12px 14px', background: 'var(--amber-dim)', borderRadius: 10, fontSize: 12, color: 'var(--amber)' }}>
        Seul un administrateur peut créer ou supprimer un compte. Un mécano n'a accès qu'à ses propres tâches, son pointage et ses diagnostics.
      </div>

      {data.techniciens.length === 0 ? (
        <Card><Empty icon={<UserCog size={40} />} title="Aucun compte" subtitle="Ajoutez un compte administrateur ou mécano." action={<Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Créer</Btn>} /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
          {data.techniciens.map((t, i) => (
            <Card key={t.id} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: t.type === 'admin' ? 'var(--amber-dim)' : 'var(--ink-3)', color: t.type === 'admin' ? 'var(--amber)' : 'var(--text-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>
                  {t.nom.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{t.nom}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{t.role}</div>
                </div>
                <Badge color={t.type === 'admin' ? 'var(--amber)' : 'var(--text-3)'} bg={t.type === 'admin' ? 'var(--amber-dim)' : 'var(--ink-3)'}>
                  {t.type === 'admin' ? <ShieldCheck size={12} /> : <Wrench size={12} />} {t.type === 'admin' ? 'Admin' : 'Mécano'}
                </Badge>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-3)', marginBottom: 14 }}>
                <Phone size={12} /> {t.tel || '—'}
              </div>
              <div style={{ display: 'flex', gap: 8, paddingTop: 14, borderTop: '1px solid var(--wire)', flexWrap: 'wrap' }}>
                {t.id === activeTech?.id && <Badge color="var(--green)" bg="var(--green-dim)" dot>Connecté</Badge>}
                <Btn size="sm" variant="ghost" onClick={() => setToReset(t)} icon={<KeyRound size={14} />} style={{ marginLeft: 'auto' }}>
                  Mot de passe
                </Btn>
                <Btn size="sm" variant="subtle" onClick={() => requestDelete(t)} icon={<Trash2 size={14} />} style={{ color: 'var(--red)' }}>
                  Supprimer
                </Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      <AddCompteModal open={showAdd} onClose={() => setShowAdd(false)} />

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Supprimer ce compte ?"
        subtitle={toDelete ? `${toDelete.nom} — ${toDelete.role}` : ''}
        icon={<Trash2 size={18} />}
        footer={<><Btn variant="ghost" onClick={() => setToDelete(null)}>Annuler</Btn><Btn variant="danger" onClick={confirmDelete}>Supprimer définitivement</Btn></>}
      >
        <p style={{ fontSize: 13, color: 'var(--text-2)' }}>
          Cette action est irréversible. Les tâches assignées à ce compte seront retirées et le compte ne pourra plus se connecter à l'atelier.
        </p>
      </Modal>

      <ResetPasswordModal tech={toReset} onClose={() => setToReset(null)} />
    </div>
  );
}

function AddCompteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({ nom: '', role: '', tel: '', type: 'mecano' as 'admin' | 'mecano', motDePasse: '', confirmation: '' });
  const [showPwd, setShowPwd] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.nom.trim()) { toast('Nom requis', 'error'); return; }
    if (!form.role.trim()) { toast('Fonction / rôle requis', 'error'); return; }
    if (form.motDePasse.length < 4) { toast('Le mot de passe doit contenir au moins 4 caractères', 'error'); return; }
    if (form.motDePasse !== form.confirmation) { toast('Les mots de passe ne correspondent pas', 'error'); return; }
    const newId = Math.max(0, ...data.techniciens.map((t) => t.id)) + 1;
    const compte: Technicien = {
      id: newId,
      nom: form.nom.trim(),
      role: form.role.trim(),
      tel: form.tel.trim(),
      type: form.type,
      motDePasse: form.motDePasse,
    };
    setData((prev) => ({ ...prev, techniciens: [...prev.techniciens, compte] }));
    toast('Compte créé');
    onClose();
    setForm({ nom: '', role: '', tel: '', type: 'mecano', motDePasse: '', confirmation: '' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Ajouter un compte" subtitle="Créer un compte administrateur ou mécano" icon={<UserCog size={18} />} footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Créer le compte</Btn></>}>
      <Input label="Nom complet" value={form.nom} onChange={(v) => set('nom', v)} required placeholder="Ex: Sophie D." />
      <Select
        label="Type de compte"
        value={form.type}
        onChange={(v) => set('type', v)}
        options={[{ value: 'mecano', label: 'Mécano — accès limité à ses tâches, pointage, diagnostics' }, { value: 'admin', label: "Administrateur — accès complet à l'atelier" }]}
      />
      <Input label="Fonction / rôle" value={form.role} onChange={(v) => set('role', v)} required placeholder="Ex: Mécanicien — freinage" />
      <Input label="Téléphone" value={form.tel} onChange={(v) => set('tel', v)} placeholder="Ex: +32 470 55 00 06" />
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <Input label="Mot de passe" value={form.motDePasse} onChange={(v) => set('motDePasse', v)} type={showPwd ? 'text' : 'password'} required placeholder="4 caractères minimum" />
        </div>
        <button type="button" onClick={() => setShowPwd((s) => !s)} style={{ marginBottom: 14, color: 'var(--text-3)', padding: 8 }} title={showPwd ? 'Masquer' : 'Afficher'}>
          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <Input label="Confirmer le mot de passe" value={form.confirmation} onChange={(v) => set('confirmation', v)} type={showPwd ? 'text' : 'password'} required />
    </Modal>
  );
}

function ResetPasswordModal({ tech, onClose }: { tech: Technicien | null; onClose: () => void }) {
  const { setData, toast } = useApp();
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const submit = () => {
    if (!tech) return;
    if (motDePasse.length < 4) { toast('Le mot de passe doit contenir au moins 4 caractères', 'error'); return; }
    if (motDePasse !== confirmation) { toast('Les mots de passe ne correspondent pas', 'error'); return; }
    setData((prev) => ({
      ...prev,
      techniciens: prev.techniciens.map((t) => t.id === tech.id ? { ...t, motDePasse } : t),
    }));
    toast(`Mot de passe mis à jour pour ${tech.nom}`);
    setMotDePasse('');
    setConfirmation('');
    onClose();
  };

  return (
    <Modal
      open={!!tech}
      onClose={() => { setMotDePasse(''); setConfirmation(''); onClose(); }}
      title="Changer le mot de passe"
      subtitle={tech ? `${tech.nom} — ${tech.role}` : ''}
      icon={<KeyRound size={18} />}
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Enregistrer</Btn></>}
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <Input label="Nouveau mot de passe" value={motDePasse} onChange={setMotDePasse} type={showPwd ? 'text' : 'password'} required placeholder="4 caractères minimum" />
        </div>
        <button type="button" onClick={() => setShowPwd((s) => !s)} style={{ marginBottom: 14, color: 'var(--text-3)', padding: 8 }} title={showPwd ? 'Masquer' : 'Afficher'}>
          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <Input label="Confirmer le mot de passe" value={confirmation} onChange={setConfirmation} type={showPwd ? 'text' : 'password'} required />
    </Modal>
  );
}
