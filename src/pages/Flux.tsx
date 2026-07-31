import { useState, useMemo, useEffect } from 'react';
import {
  CarFront, Plus, Search, Filter, ArrowRight, ArrowDownToLine,
  ArrowUpFromLine, Wrench, Fuel, Key, Calendar, User, Phone, ScanText,
  History, Stethoscope, Euro, Info, Users,
} from 'lucide-react';
import { useApp } from '../store';
import { Card, Badge, Btn, Input, Select, Textarea, ProgressBar, Empty } from '../components/ui';
import { Modal } from '../components/Modal';
import { CarteGriseScanner } from '../components/CarteGriseScanner';
import { statutColor, statutBg, formatDateShort, TODAY, EUR, fullName, findClientMatch, findClientByFullName, searchClients } from '../utils';
import type { CarteGriseData } from '../utils/ocrParser';
import type { Vehicule, PageId, Client } from '../types';

export function FluxPage() {
  const { data, setData, toast } = useApp();
  const [search, setSearch] = useState('');
  const [filterStatut, setFilterStatut] = useState('all');
  const [showEntry, setShowEntry] = useState(false);
  const [detailVeh, setDetailVeh] = useState<Vehicule | null>(null);
  const [showExit, setShowExit] = useState<Vehicule | null>(null);

  const filtered = useMemo(() => {
    return data.vehicules
      .filter((v) => v.statut !== 'Sorti')
      .filter((v) => filterStatut === 'all' || v.statut === filterStatut)
      .filter(
        (v) =>
          v.immat.toLowerCase().includes(search.toLowerCase()) ||
          v.model.toLowerCase().includes(search.toLowerCase()) ||
          v.client.toLowerCase().includes(search.toLowerCase())
      );
  }, [data.vehicules, search, filterStatut]);

  // L'avancement est désormais calculé automatiquement (diagnostic, interventions,
  // tâches liées, disponibilité des pièces) — plus besoin de cliquer "+10%" à chaque étape.
  // On garde uniquement une option pour forcer manuellement le statut "Prêt" dans les cas particuliers.
  const forceReady = (id: number) => {
    setData((prev) => ({
      ...prev,
      vehicules: prev.vehicules.map((v) => (v.id === id ? { ...v, avancement: 100, statut: 'Prêt' } : v)),
    }));
    toast('Véhicule marqué comme prêt');
  };

  return (
    <div className="page-fade-enter" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par immat, modèle, client..."
            style={{
              width: '100%',
              padding: '10px 14px 10px 40px',
              background: 'var(--ink-2)',
              border: '1px solid var(--wire)',
              borderRadius: 10,
              fontSize: 13,
              color: 'var(--text)',
              outline: 'none',
            }}
          />
        </div>
        <select
          value={filterStatut}
          onChange={(e) => setFilterStatut(e.target.value)}
          style={{
            padding: '10px 14px',
            background: 'var(--ink-2)',
            border: '1px solid var(--wire)',
            borderRadius: 10,
            fontSize: 13,
            color: 'var(--text)',
            cursor: 'pointer',
          }}
        >
          <option value="all">Tous les statuts</option>
          <option value="En diagnostic">En diagnostic</option>
          <option value="En réparation">En réparation</option>
          <option value="En attente pièces">En attente pièces</option>
          <option value="Prêt">Prêt</option>
        </select>
        <Btn icon={<Plus size={16} />} onClick={() => setShowEntry(true)}>
          Nouvelle entrée
        </Btn>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <Empty
            icon={<CarFront size={40} />}
            title="Aucun véhicule"
            subtitle="Aucun véhicule ne correspond à votre recherche."
            action={<Btn icon={<Plus size={16} />} onClick={() => setShowEntry(true)}>Enregistrer une entrée</Btn>}
          />
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 14 }}>
          {filtered.map((v, i) => (
            <Card
              key={v.id}
              hover
              onClick={() => setDetailVeh(v)}
              style={{ animation: `fadeInUp 0.4s ${i * 0.04}s both`, padding: 16 }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: statutBg(v.statut), color: statutColor(v.statut), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CarFront size={18} />
                  </div>
                  <div>
                    <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--strong)' }}>{v.immat}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{v.annee}</div>
                  </div>
                </div>
                <Badge color={statutColor(v.statut)} bg={statutBg(v.statut)} dot>{v.statut}</Badge>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {v.model}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 12 }}>{v.client}</div>
              <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-3)', marginBottom: 12 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Fuel size={12} /> {v.carb}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {formatDateShort(v.entree)}</span>
                <span className="mono">{v.km.toLocaleString('fr-BE')} km</span>
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-3)', marginBottom: 4 }}>
                  <span>Avancement</span>
                  <span className="mono" style={{ fontWeight: 700, color: statutColor(v.statut) }}>{v.avancement}%</span>
                </div>
                <ProgressBar value={v.avancement} color={statutColor(v.statut)} />
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {v.prio === 'Urgent' && <Badge color="var(--red)" bg="var(--red-dim)">Urgent</Badge>}
                <span style={{ fontSize: 11, color: 'var(--text-3)', marginLeft: 'auto' }}>Tech: {v.tech}</span>
              </div>
              {v.statut === 'Prêt' && (
                <div onClick={(e) => e.stopPropagation()} style={{ marginTop: 12 }}>
                  <Btn size="sm" icon={<ArrowUpFromLine size={14} />} style={{ width: '100%' }} onClick={() => setShowExit(v)}>
                    Sortie véhicule
                  </Btn>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <EntryModal open={showEntry} onClose={() => setShowEntry(false)} />
      <DetailModal veh={detailVeh} onClose={() => setDetailVeh(null)} onForceReady={forceReady} onExit={(v) => { setDetailVeh(null); setShowExit(v); }} />
      <ExitModal veh={showExit} onClose={() => setShowExit(null)} />
    </div>
  );
}

function EntryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [form, setForm] = useState({
    immat: '', chassis: '', model: '', annee: '2020', km: '0', carb: 'Diesel',
    bvt: 'Manuelle', prenom: '', nom: '', tel: '', email: '', motif: '', type: 'Diagnostic',
    prio: 'Normale', tech: data.techniciens[0]?.nom || '', carburant_niv: '1/2',
    cles: '1 clé', obs: '',
  });
  const [showScanner, setShowScanner] = useState(false);
  const [linkedClient, setLinkedClient] = useState<Client | null>(null);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  // Autocomplétion client : pendant la saisie du prénom/nom, on propose les clients déjà
  // en base pour ne jamais faire retaper téléphone/email/adresse à quelqu'un de connu.
  // La liste se masque automatiquement une fois qu'un client a été sélectionné.
  const rawClientSuggestions = useMemo(
    () => searchClients(data.clients, fullName(form.prenom, form.nom)),
    [data.clients, form.prenom, form.nom]
  );
  const typedName = fullName(form.prenom, form.nom).trim().toLowerCase();
  const clientSuggestions = linkedClient && fullName(linkedClient.prenom, linkedClient.nom).toLowerCase() === typedName
    ? []
    : rawClientSuggestions;

  const applyClient = (c: Client) => {
    setForm((f) => ({ ...f, prenom: c.prenom, nom: c.nom, tel: c.tel, email: c.email === '—' ? '' : c.email }));
    setLinkedClient(c);
    toast(`Client existant sélectionné — ${c.visites} visite${c.visites > 1 ? 's' : ''} précédente${c.visites > 1 ? 's' : ''}, coordonnées pré-remplies`);
  };

  // Historique du véhicule : si l'immatriculation saisie correspond à un véhicule déjà passé
  // à l'atelier, on retrouve ses passages précédents pour informer le mécano/l'accueil.
  const pastVisits = form.immat.trim()
    ? data.vehicules.filter((v) => v.immat.toLowerCase() === form.immat.trim().toLowerCase())
    : [];
  const lastVisit = pastVisits[0];

  const prefillFromHistory = () => {
    if (!lastVisit) return;
    const [histPrenom, ...histNomParts] = lastVisit.client.split(' ');
    setForm((f) => ({
      ...f,
      chassis: lastVisit.chassis !== '—' ? lastVisit.chassis : f.chassis,
      model: lastVisit.model || f.model,
      annee: String(lastVisit.annee) || f.annee,
      carb: lastVisit.carb || f.carb,
      bvt: lastVisit.bvt || f.bvt,
      prenom: histPrenom || f.prenom,
      nom: histNomParts.join(' ') || f.nom,
      tel: lastVisit.tel || f.tel,
      email: lastVisit.email || f.email,
    }));
    toast(`Champs pré-remplis depuis le dernier passage (${formatDateShort(lastVisit.entree)})`);
  };

  const handleScanned = (cg: CarteGriseData) => {
    setForm((f) => ({
      ...f,
      immat: cg.immat || f.immat,
      chassis: cg.chassis || f.chassis,
      model: [cg.marque, cg.model].filter(Boolean).join(' ').trim() || f.model,
      annee: cg.annee || f.annee,
      km: cg.km || f.km,
      carb: cg.carb || f.carb,
      bvt: cg.bvt || f.bvt,
      prenom: cg.prenom || f.prenom,
      nom: cg.nom || f.nom,
      obs: [cg.couleur && `Couleur: ${cg.couleur}`, cg.puissance && `Puissance: ${cg.puissance} kW`, cg.cylindree && `Cylindrée: ${cg.cylindree} cc`, cg.ptac && `PTAC: ${cg.ptac} kg`].filter(Boolean).join(' — ') || f.obs,
    }));
    // Si le titulaire scanné correspond déjà à un client connu, on récupère aussitôt
    // son téléphone/email en base plutôt que de laisser ces champs vides.
    const match = findClientMatch(data.clients, cg.prenom, cg.nom);
    if (match) {
      setForm((f) => ({ ...f, tel: match.tel || f.tel, email: match.email === '—' ? f.email : match.email }));
      setLinkedClient(match);
      toast(`${Math.round(cg.confidence * 100)}% des champs remplis — client existant reconnu (${match.visites} visite${match.visites > 1 ? 's' : ''})`);
    } else {
      toast(`${Math.round(cg.confidence * 100)}% des champs remplis depuis la carte grise`);
    }
  };

  const submit = () => {
    if (!form.immat || !form.model || !form.prenom || !form.nom) {
      toast('Veuillez remplir les champs obligatoires (immatriculation, modèle, prénom et nom du client)', 'error');
      return;
    }
    const clientName = fullName(form.prenom, form.nom);
    const isExisting = !!findClientMatch(data.clients, form.prenom, form.nom, form.tel);
    const newVeh: Vehicule = {
      id: data.nextId,
      immat: form.immat,
      chassis: form.chassis || '—',
      model: form.model,
      annee: Number(form.annee) || 2020,
      km: Number(form.km) || 0,
      carb: form.carb,
      bvt: form.bvt,
      client: clientName,
      tel: form.tel,
      email: form.email,
      motif: form.motif,
      type: form.type,
      prio: form.prio,
      tech: form.tech,
      entree: TODAY(),
      delai: TODAY(),
      statut: 'En diagnostic',
      carburant_niv: form.carburant_niv,
      cles: form.cles,
      obs: form.obs,
      avancement: 10,
      obd_codes: [],
      travaux: [],
      montant: 0,
      kmSortie: null,
      sortie: null,
      next_maintenance: null,
    };
    setData((prev) => {
      // Recherche robuste (accents/casse/téléphone) : un client déjà connu n'est
      // jamais recréé en double, quelle que soit la façon dont son nom a été tapé/scanné.
      const existingClient = findClientMatch(prev.clients, form.prenom, form.nom, form.tel);
      const vehLabel = `${form.model} — ${form.immat}`;
      const updatedClients = existingClient
        ? prev.clients.map((c) =>
            c.id === existingClient.id
              ? {
                  ...c,
                  tel: form.tel || c.tel,
                  email: form.email || c.email,
                  visites: c.visites + 1,
                  dernier: TODAY(),
                  vehs: c.vehs.includes(vehLabel) ? c.vehs : [...c.vehs, vehLabel],
                }
              : c
          )
        : [
            {
              id: Date.now(),
              prenom: form.prenom,
              nom: form.nom,
              tel: form.tel,
              email: form.email || '—',
              adresse: '',
              visites: 1,
              dernier: TODAY(),
              total: 0,
              vehs: [vehLabel],
            },
            ...prev.clients,
          ];
      return {
        ...prev,
        vehicules: [newVeh, ...prev.vehicules],
        clients: updatedClients,
        nextId: prev.nextId + 1,
      };
    });
    toast(isExisting ? `Véhicule ${form.immat} enregistré pour un client existant` : `Véhicule ${form.immat} enregistré — nouveau client ajouté à la base`);
    onClose();
    setForm({ immat: '', chassis: '', model: '', annee: '2020', km: '0', carb: 'Diesel', bvt: 'Manuelle', prenom: '', nom: '', tel: '', email: '', motif: '', type: 'Diagnostic', prio: 'Normale', tech: data.techniciens[0]?.nom || '', carburant_niv: '1/2', cles: '1 clé', obs: '' });
    setLinkedClient(null);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nouvelle entrée véhicule"
      subtitle="Enregistrer un véhicule entrant à l'atelier"
      icon={<ArrowDownToLine size={18} />}
      wide
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Enregistrer</Btn></>}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--amber-dim)', border: '1px solid var(--amber)', borderRadius: 12, marginBottom: 18, cursor: 'pointer', transition: 'all 0.15s' }}
        onClick={() => setShowScanner(true)}
        onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.15)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
      >
        <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--amber)', color: '#1a1206', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <ScanText size={18} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Scanner la carte grise</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Prenez en photo la carte grise pour remplir les champs automatiquement</div>
        </div>
        <span style={{ fontSize: 11, color: 'var(--amber)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Scanner →</span>
      </div>
      {pastVisits.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--blue-dim)', border: '1px solid var(--blue)', borderRadius: 12, marginBottom: 18 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <History size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Véhicule déjà connu — {pastVisits.length} passage{pastVisits.length > 1 ? 's' : ''} précédent{pastVisits.length > 1 ? 's' : ''}</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Dernier passage le {formatDateShort(lastVisit.entree)} — {lastVisit.model} — {lastVisit.client}</div>
          </div>
          <Btn size="sm" variant="ghost" onClick={prefillFromHistory}>Pré-remplir</Btn>
        </div>
      )}
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <Input label="Immatriculation" value={form.immat} onChange={(v) => set('immat', v)} required mono />
        <Input label="Châssis (VIN)" value={form.chassis} onChange={(v) => set('chassis', v)} mono />
        <Input label="Modèle" value={form.model} onChange={(v) => set('model', v)} required />
        <Input label="Année" value={form.annee} onChange={(v) => set('annee', v)} type="number" />
        <Input label="Kilométrage" value={form.km} onChange={(v) => set('km', v)} type="number" mono />
        <Select label="Carburant" value={form.carb} onChange={(v) => set('carb', v)} options={[
          { value: 'Diesel', label: 'Diesel' }, { value: 'Essence', label: 'Essence' },
          { value: 'Hybride', label: 'Hybride' }, { value: 'Électrique', label: 'Électrique' },
        ]} />
        <Select label="Boîte" value={form.bvt} onChange={(v) => set('bvt', v)} options={[
          { value: 'Manuelle', label: 'Manuelle' }, { value: 'Automatique', label: 'Automatique' },
          { value: 'DSG / PDK', label: 'DSG / PDK' }, { value: 'CVT', label: 'CVT' },
        ]} />
        <Select label="Type" value={form.type} onChange={(v) => set('type', v)} options={[
          { value: 'Diagnostic', label: 'Diagnostic' }, { value: 'Révision', label: 'Révision' },
          { value: 'Réparation', label: 'Réparation' }, { value: 'Entretien rapide', label: 'Entretien rapide' },
        ]} />
        <div style={{ position: 'relative' }}>
          <Input label="Prénom" value={form.prenom} onChange={(v) => { set('prenom', v); if (linkedClient) setLinkedClient(null); }} required />
          {clientSuggestions.length > 0 && (
            <ClientSuggestionsDropdown suggestions={clientSuggestions} onPick={applyClient} />
          )}
        </div>
        <div style={{ position: 'relative' }}>
          <Input label="Nom" value={form.nom} onChange={(v) => { set('nom', v); if (linkedClient) setLinkedClient(null); }} required />
        </div>
        {linkedClient ? (
          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 8, marginTop: -8, marginBottom: 14, padding: '8px 12px', background: 'var(--green-dim)', border: '1px solid var(--green)', borderRadius: 8, fontSize: 11, color: 'var(--green)' }}>
            <Users size={13} style={{ flexShrink: 0 }} />
            Client existant reconnu — {linkedClient.visites} visite{linkedClient.visites > 1 ? 's' : ''} précédente{linkedClient.visites > 1 ? 's' : ''}, coordonnées déjà en base
          </div>
        ) : (form.prenom || form.nom) ? (
          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 8, marginTop: -8, marginBottom: 14, padding: '8px 12px', background: 'var(--ink)', borderRadius: 8, fontSize: 11, color: 'var(--text-3)' }}>
            <Users size={13} style={{ flexShrink: 0 }} />
            Nouveau client — il sera automatiquement ajouté à la base clients
          </div>
        ) : null}
        <Input label="Téléphone" value={form.tel} onChange={(v) => set('tel', v)} />
        <Input label="Email" value={form.email} onChange={(v) => set('email', v)} type="email" />
        <Select label="Priorité" value={form.prio} onChange={(v) => set('prio', v)} options={[
          { value: 'Normale', label: 'Normale' }, { value: 'Haute', label: 'Haute' }, { value: 'Urgent', label: 'Urgent' },
        ]} />
        <Select label="Technicien" value={form.tech} onChange={(v) => set('tech', v)} options={data.techniciens.map((t) => ({ value: t.nom, label: t.nom }))} />
        <Select label="Niveau carburant" value={form.carburant_niv} onChange={(v) => set('carburant_niv', v)} options={[
          { value: 'Plein', label: 'Plein' }, { value: '3/4', label: '3/4' }, { value: '1/2', label: '1/2' },
          { value: '1/4', label: '1/4' }, { value: 'Réserve', label: 'Réserve' },
        ]} />
        <Select label="Clés" value={form.cles} onChange={(v) => set('cles', v)} options={[
          { value: '1 clé', label: '1 clé' }, { value: '2 clés', label: '2 clés' }, { value: '0 clé', label: 'Aucune' },
        ]} />
      </div>
      <Textarea label="Motif / observations" value={form.motif} onChange={(v) => set('motif', v)} placeholder="Décrivez la raison de l'entrée et observations..." rows={3} />
      <CarteGriseScanner open={showScanner} onClose={() => setShowScanner(false)} onParsed={handleScanned} />
    </Modal>
  );
}

function ClientSuggestionsDropdown({ suggestions, onPick }: { suggestions: Client[]; onPick: (c: Client) => void }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        zIndex: 20,
        marginTop: 4,
        background: 'var(--ink-2)',
        border: '1px solid var(--wire-2)',
        borderRadius: 10,
        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        overflow: 'hidden',
      }}
    >
      {suggestions.map((c) => (
        <div
          key={c.id}
          // onMouseDown (pas onClick) pour appliquer la sélection avant que le blur
          // du champ ne se déclenche et ne referme la liste.
          onMouseDown={(e) => { e.preventDefault(); onPick(c); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
            cursor: 'pointer', borderBottom: '1px solid var(--wire)', transition: 'background 0.1s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--ink-3)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--amber-dim)', color: 'var(--amber)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 11, flexShrink: 0 }}>
            {c.prenom[0]}{c.nom[0]}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{c.prenom} {c.nom}</div>
            <div style={{ fontSize: 10, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={9} /> {c.tel || '—'}</div>
          </div>
          <span style={{ fontSize: 10, color: 'var(--text-3)' }}>{c.visites} visite{c.visites > 1 ? 's' : ''}</span>
        </div>
      ))}
    </div>
  );
}

function DetailModal({
  veh, onClose, onForceReady, onExit,
}: {
  veh: Vehicule | null;
  onClose: () => void;
  onForceReady: (id: number) => void;
  onExit: (v: Vehicule) => void;
}) {
  const { data } = useApp();
  if (!veh) return null;

  const pastVisits = data.vehicules
    .filter((v) => v.immat === veh.immat && v.id !== veh.id)
    .sort((a, b) => (a.entree < b.entree ? 1 : -1));
  const pastDiagnostics = data.diagnostics.filter((d) => d.immat === veh.immat).sort((a, b) => (a.date < b.date ? 1 : -1));
  const pastInterventions = data.interventions.filter((i) => i.immat === veh.immat).sort((a, b) => (a.date < b.date ? 1 : -1));
  const hasHistory = pastVisits.length > 0 || pastDiagnostics.length > 0 || pastInterventions.length > 0;
  const isReady = veh.avancement >= 100 || veh.statut === 'Prêt';

  return (
    <Modal
      open={!!veh}
      onClose={onClose}
      title={veh.model}
      subtitle={`${veh.immat} — ${veh.client}`}
      icon={<CarFront size={18} />}
      wide
      footer={
        <>
          {!isReady && <Btn variant="ghost" onClick={() => onForceReady(veh.id)}>Marquer prêt manuellement</Btn>}
          {isReady ? (
            <Btn icon={<ArrowUpFromLine size={16} />} onClick={() => onExit(veh)}>Sortie véhicule</Btn>
          ) : null}
        </>
      }
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--ink)', borderRadius: 8, fontSize: 11, color: 'var(--text-3)', marginBottom: 16 }}>
        <Info size={13} style={{ flexShrink: 0 }} />
        Avancement calculé automatiquement selon le diagnostic, les interventions, les tâches liées et la disponibilité des pièces.
      </div>
      <div className="resp-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px', marginBottom: 16 }}>
        <DetailRow icon={<Calendar size={14} />} label="Entrée" value={formatDateShort(veh.entree)} />
        <DetailRow icon={<Calendar size={14} />} label="Échéance" value={formatDateShort(veh.delai)} />
        <DetailRow icon={<Wrench size={14} />} label="Technicien" value={veh.tech} />
        <DetailRow icon={<Fuel size={14} />} label="Carburant" value={`${veh.carburant_niv} — ${veh.carb}`} />
        <DetailRow icon={<Key size={14} />} label="Clés" value={veh.cles} />
        <DetailRow icon={<CarFront size={14} />} label="KM" value={`${veh.km.toLocaleString('fr-BE')} km`} />
      </div>
      <div style={{ padding: 14, background: 'var(--ink)', borderRadius: 10, marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Motif</div>
        <p style={{ fontSize: 13, color: 'var(--text)', margin: 0 }}>{veh.motif || '—'}</p>
      </div>
      {veh.obs && (
        <div style={{ padding: 14, background: 'var(--amber-dim)', borderRadius: 10, marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: 'var(--amber)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>Observations</div>
          <p style={{ fontSize: 13, color: 'var(--text-2)', margin: 0 }}>{veh.obs}</p>
        </div>
      )}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>
          <span>Avancement</span>
          <span className="mono" style={{ fontWeight: 700, color: statutColor(veh.statut) }}>{veh.avancement}%</span>
        </div>
        <ProgressBar value={veh.avancement} color={statutColor(veh.statut)} height={8} />
      </div>
      {veh.obd_codes.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: hasHistory ? 16 : 0 }}>
          {veh.obd_codes.map((c) => (
            <span key={c} className="mono" style={{ padding: '4px 10px', borderRadius: 6, background: 'var(--red-dim)', color: 'var(--red)', fontSize: 12, fontWeight: 700 }}>{c}</span>
          ))}
        </div>
      )}
      {hasHistory && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.5, margin: '4px 0 10px' }}>
            <History size={13} /> Historique du véhicule ({pastVisits.length} passage{pastVisits.length !== 1 ? 's' : ''} précédent{pastVisits.length !== 1 ? 's' : ''})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
            {pastVisits.map((v) => (
              <div key={`v-${v.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--ink)', borderRadius: 8, fontSize: 12 }}>
                <CarFront size={14} style={{ color: 'var(--text-3)', flexShrink: 0 }} />
                <span style={{ flex: 1, color: 'var(--text)' }}>{v.motif || v.type}</span>
                <Badge color={statutColor(v.statut)} bg={statutBg(v.statut)}>{v.statut}</Badge>
                <span style={{ color: 'var(--text-3)' }}>{formatDateShort(v.entree)}</span>
              </div>
            ))}
            {pastDiagnostics.map((d) => (
              <div key={`d-${d.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--ink)', borderRadius: 8, fontSize: 12 }}>
                <Stethoscope size={14} style={{ color: 'var(--text-3)', flexShrink: 0 }} />
                <span className="mono" style={{ color: 'var(--text)' }}>{d.codes}</span>
                <span style={{ flex: 1, color: 'var(--text-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.systemes}</span>
                <span style={{ color: 'var(--text-3)' }}>{formatDateShort(d.date)}</span>
              </div>
            ))}
            {pastInterventions.map((i) => (
              <div key={`i-${i.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--ink)', borderRadius: 8, fontSize: 12 }}>
                <Wrench size={14} style={{ color: 'var(--text-3)', flexShrink: 0 }} />
                <span style={{ flex: 1, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i.op}</span>
                <span className="mono" style={{ color: 'var(--green)', fontWeight: 700 }}>{EUR(i.total)}</span>
                <span style={{ color: 'var(--text-3)' }}>{formatDateShort(i.date)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--wire)' }}>
      <span style={{ color: 'var(--text-3)', flexShrink: 0 }}>{icon}</span>
      <span style={{ fontSize: 11, color: 'var(--text-3)', flex: 1 }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)' }}>{value}</span>
    </div>
  );
}

function ExitModal({ veh, onClose }: { veh: Vehicule | null; onClose: () => void }) {
  const { data, setData, toast } = useApp();
  const [kmSortie, setKmSortie] = useState('');
  const [montant, setMontant] = useState('');
  const [nextMaint, setNextMaint] = useState('');

  // Sortie plus fluide : dès qu'un véhicule est ouvert, les champs sont pré-remplis
  // automatiquement (km actuel, montant déduit des interventions facturées, prochaine
  // maintenance suggérée) — il suffit de vérifier et de confirmer en un clic.
  useEffect(() => {
    if (!veh) return;
    const relatedTotal = data.interventions
      .filter((i) => i.immat === veh.immat && (!veh.entree || i.date >= veh.entree))
      .reduce((s, i) => s + i.total, 0);
    setKmSortie(String(veh.km));
    setMontant(String(veh.montant > 0 ? veh.montant : relatedTotal));
    setNextMaint(`Vidange ${(veh.km + 10000).toLocaleString('fr-BE')} km`);
  }, [veh?.id]);

  if (!veh) return null;

  const submit = () => {
    if (!veh) return;
    const vehId = veh.id;
    setData((prev) => {
      const montantNum = Number(montant) || 0;
      const targetVeh = prev.vehicules.find((v) => v.id === vehId);
      return {
        ...prev,
        vehicules: prev.vehicules.map((v) =>
          v.id === vehId
            ? { ...v, statut: 'Sorti', sortie: TODAY(), kmSortie: Number(kmSortie) || v.km, montant: montantNum, next_maintenance: nextMaint || null, avancement: 100 }
            : v
        ),
        clients: prev.clients.map((c) => {
          if (!targetVeh) return c;
          const match = findClientByFullName(prev.clients, targetVeh.client);
          if (match && c.id === match.id) {
            return { ...c, total: c.total + montantNum };
          }
          return c;
        }),
      };
    });
    toast(`${veh.immat} marqué comme sorti`);
    onClose();
    setKmSortie(''); setMontant(''); setNextMaint('');
  };

  return (
    <Modal
      open={!!veh}
      onClose={onClose}
      title="Sortie de véhicule"
      subtitle={`${veh.model} — ${veh.immat}`}
      icon={<ArrowUpFromLine size={18} />}
      footer={<><Btn variant="ghost" onClick={onClose}>Annuler</Btn><Btn onClick={submit}>Confirmer la sortie</Btn></>}
    >
      <div style={{ padding: '8px 12px', background: 'var(--ink)', borderRadius: 8, fontSize: 11, color: 'var(--text-3)', marginBottom: 14 }}>
        Champs pré-remplis automatiquement à partir du véhicule et des interventions facturées — modifiez-les si besoin puis confirmez.
      </div>
      <Input label="KM de sortie" value={kmSortie} onChange={setKmSortie} type="number" mono />
      <Input label="Montant facturé (€)" value={montant} onChange={setMontant} type="number" mono />
      <Input label="Prochaine maintenance" value={nextMaint} onChange={setNextMaint} placeholder="Ex: Vidange 10 000 km" />
    </Modal>
  );
}
