import { useState } from 'react';
import { Users, Plus, Search, Phone, Mail, MapPin, Car, Eye, X } from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { EUR, formatDate, fullName } from '../utils';
import type { Client } from '../types';

export function ClientsPage() {
  const { data, setData, toast } = useApp();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [detail, setDetail] = useState<Client | null>(null);

  const filtered = data.clients.filter(
    (c) =>
      `${c.prenom} ${c.nom}`.toLowerCase().includes(search.toLowerCase()) ||
      c.tel.includes(search) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  const del = (id: number) => {
    setData((prev) => ({ ...prev, clients: prev.clients.filter((c) => c.id !== id) }));
    toast('Client supprimé', 'info');
    setDetail(null);
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un client..." style={{ width: '100%', padding: '10px 14px 10px 40px', background: 'var(--ink-2)', border: '1px solid var(--wire)', borderRadius: 10, fontSize: 13, color: 'var(--text)', outline: 'none' }} />
        </div>
        <Btn icon={<Plus size={16} />} onClick={() => setShowAdd(true)}>Nouveau client</Btn>
      </div>

      {filtered.length === 0 ? (
        <Card><Empty icon={<Users size={40} />} title="Aucun client" subtitle="Ajoutez votre premier client." /></Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
          {filtered.map((c, i) => (
            <Card key={c.id} hover onClick={() => setDetail(c)} style={{ animation: `fadeInUp 0.4s ${i * 0.05}s both` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--amber-dim)', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                  {c.prenom[0]}{c.nom[0]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{c.prenom} {c.nom}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={10} /> {c.tel}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)' }}>Visites</div><div className="cond" style={{ fontSize: 16, fontWeight: 700 }}>{c.visites}</div></div>
                <div><div style={{ fontSize: 10, color: 'var(--text-3)' }}>Total</div><div className="cond" style={{ fontSize: 16, fontWeight: 700, color: 'var(--green)' }}>{EUR(c.total)}</div></div>
                <div style={{ marginLeft: 'auto' }}><div style={{ fontSize: 10, color: 'var(--text-3)' }}>Dernier</div><div style={{ fontSize: 12, fontWeight: 600 }}>{formatDate(c.dernier)}</div></div>
              </div>
              {c.vehs.length > 0 && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--wire)', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {c.vehs.map((v) => <Badge key={v} color="var(--text-3)" bg="var(--ink-3)">{v}</Badge>)}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <AddClientModal open={showAdd} onClose={() => setShowAdd(false)} />
      <ClientDetail client={detail} onClose={() => setDetail(null)} onDelete={del} />
    </div>
  );
}

function AddClientModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({ prenom: '', nom: '', tel: '', email: '', adresse: '' });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.prenom || !form.nom) { toast('Prénom et nom requis', 'error'); return; }
    const c: Client = {
      id: Date.now(),
      prenom: form.prenom, nom: form.nom, tel: form.tel, email: form.email || '—',
      adresse: form.adresse || '—', visites: 0, dernier: new Date().toISOString().slice(0, 10), total: 0, vehs: [],
    };
    setData((prev) => ({ ...prev, clients: [c, ...prev.clients] }));
    toast('Client ajouté');
    onClose();
    setForm({ prenom: '', nom: '', tel: '', email: '', adresse: '' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouveau client" icon={<Users size={18} />} footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Ajouter</Btn></>}>
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Prénom" value={form.prenom} onChange={(v) => set('prenom', v)} required />
        <Input label="Nom" value={form.nom} onChange={(v) => set('nom', v)} required />
        <Input label="Téléphone" value={form.tel} onChange={(v) => set('tel', v)} />
        <Input label="Email" value={form.email} onChange={(v) => set('email', v)} type="email" />
      </div>
      <Input label="Adresse" value={form.adresse} onChange={(v) => set('adresse', v)} />
    </Modal>
  );
}

function ClientDetail({ client, onClose, onDelete }: { client: Client | null; onClose: () => void; onDelete: (id: number) => void }) {
  const { data } = useApp();
  if (!client) return null;
  const vehs = data.vehicules.filter((v) => v.client === fullName(client.prenom, client.nom));
  return (
    <Modal open={!!client} onClose={onClose} title={`${client.prenom} ${client.nom}`} subtitle="Fiche client" icon={<Users size={18} />} wide footer={<><Btn variant="danger" onClick={() => onDelete(client.id)}>Supprimer</Btn><Btn variant="ghost" onClick={onClose}>Fermer</Btn></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <InfoRow icon={<Phone size={14} />} label="Téléphone" value={client.tel} />
          <InfoRow icon={<Mail size={14} />} label="Email" value={client.email} />
          <InfoRow icon={<MapPin size={14} />} label="Adresse" value={client.adresse} />
          <InfoRow icon={<Car size={14} />} label="Véhicules" value={String(client.vehs.length)} />
        </div>
        <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 140px), 1fr))', gap: 12 }}>
          <div style={{ padding: 14, background: 'var(--ink)', borderRadius: 10, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'var(--text-3)' }}>VISITES</div><div className="cond" style={{ fontSize: 24, fontWeight: 700 }}>{client.visites}</div></div>
          <div style={{ padding: 14, background: 'var(--ink)', borderRadius: 10, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'var(--text-3)' }}>TOTAL</div><div className="cond" style={{ fontSize: 24, fontWeight: 700, color: 'var(--green)' }}>{EUR(client.total)}</div></div>
          <div style={{ padding: 14, background: 'var(--ink)', borderRadius: 10, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'var(--text-3)' }}>DERNIÈRE</div><div style={{ fontSize: 14, fontWeight: 600 }}>{formatDate(client.dernier)}</div></div>
        </div>
        {vehs.length > 0 && (
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', marginBottom: 8 }}>Véhicules</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {vehs.map((v) => (
                <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: 'var(--ink)', borderRadius: 8 }}>
                  <Car size={16} style={{ color: 'var(--amber)' }} />
                  <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{v.model}</div><div className="mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{v.immat}</div></div>
                  <Badge color="var(--text-3)" bg="var(--ink-3)">{v.statut}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, background: 'var(--ink)', borderRadius: 8 }}>
      <span style={{ color: 'var(--text-3)' }}>{icon}</span>
      <div><div style={{ fontSize: 10, color: 'var(--text-3)' }}>{label}</div><div style={{ fontSize: 12, fontWeight: 600 }}>{value}</div></div>
    </div>
  );
}
