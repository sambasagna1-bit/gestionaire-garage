import type { Vehicule, Pointage, AppData, StockItem, Client } from './types';

// --- Identité client : nom complet unique + recherche robuste -------------
// Toute l'app construit et compare les noms de client à partir de prenom/nom
// via ces helpers, pour éviter les bugs de "split(' ')" fragiles qui cassaient
// avec les noms composés (ex: "Jean-Pierre Van Der Berg").
export function fullName(prenom: string, nom: string): string {
  return [prenom.trim(), nom.trim()].filter(Boolean).join(' ');
}

function norm(s: string): string {
  return s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Retrouve un client existant par prénom+nom (insensible à la casse/accents), ou par téléphone si fourni. */
export function findClientMatch(clients: Client[], prenom: string, nom: string, tel?: string): Client | undefined {
  const p = norm(prenom);
  const n = norm(nom);
  if (p && n) {
    const byName = clients.find((c) => norm(c.prenom) === p && norm(c.nom) === n);
    if (byName) return byName;
  }
  if (tel && tel.trim()) {
    const digits = tel.replace(/\D/g, '');
    if (digits.length >= 6) {
      const byTel = clients.find((c) => c.tel.replace(/\D/g, '') === digits);
      if (byTel) return byTel;
    }
  }
  return undefined;
}

/** Retrouve un client à partir du nom complet tel que stocké sur un véhicule (ex: v.client), sans découpage fragile. */
export function findClientByFullName(clients: Client[], name: string): Client | undefined {
  const target = norm(name);
  if (!target) return undefined;
  return clients.find((c) => norm(fullName(c.prenom, c.nom)) === target);
}
export function searchClients(clients: Client[], query: string, max = 5): Client[] {
  const q = norm(query);
  if (!q) return [];
  return clients
    .filter((c) => norm(fullName(c.prenom, c.nom)).includes(q) || c.tel.replace(/\D/g, '').includes(q.replace(/\D/g, '')))
    .slice(0, max);
}

// Associe des familles de codes OBD / mots-clés de systèmes à des catégories de pièces en stock,
// pour aider le mécano à savoir directement quelle pièce utiliser lors d'un diagnostic.
const OBD_CATEGORY_HINTS: { test: (code: string) => boolean; cats: string[]; keywords: string[] }[] = [
  { test: (c) => /^P00(1[0-9])/.test(c), cats: ['Distribution'], keywords: ['distribution', 'arbre', 'came', 'calage'] },
  { test: (c) => /^P030/.test(c), cats: ['Allumage'], keywords: ['allumage', 'bougie', 'bobine', 'injection', 'rat'] },
  { test: (c) => /^P042|^P043/.test(c), cats: ['Filtres'], keywords: ['catalyseur', 'échappement', 'fap'] },
  { test: (c) => /^P01|^P02/.test(c), cats: ['Filtres'], keywords: ['air', 'carburant', 'mélange', 'injection'] },
  { test: (c) => /^C0/.test(c), cats: ['Freinage'], keywords: ['abs', 'esp', 'frein', 'roue', 'suspension', 'capteur'] },
  { test: (c) => /^B/.test(c), cats: ['Filtres'], keywords: ['habitacle', 'climatisation', 'carrosserie'] },
];

export function suggestPartsForDiagnostic(codes: string, systemes: string, stockData: StockItem[]): StockItem[] {
  const codeList = codes.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
  const sysText = systemes.toLowerCase();
  const matchedCats = new Set<string>();

  OBD_CATEGORY_HINTS.forEach((hint) => {
    const codeMatch = codeList.some((c) => hint.test(c));
    const keywordMatch = hint.keywords.some((k) => sysText.includes(k));
    if (codeMatch || keywordMatch) hint.cats.forEach((cat) => matchedCats.add(cat));
  });

  if (matchedCats.size === 0) return [];

  return stockData
    .filter((s) => matchedCats.has(s.cat))
    .sort((a, b) => (b.qty > 0 ? 1 : 0) - (a.qty > 0 ? 1 : 0) || a.nom.localeCompare(b.nom));
}

export const EUR = (n: number) =>
  new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' }).format(n || 0);

export const TODAY = () => new Date().toISOString().split('T')[0];
export const NOW = () => new Date().toTimeString().slice(0, 5);

export function statutColor(s: string): string {
  switch (s) {
    case 'En diagnostic':
    case 'Diagnostic':
      return 'var(--blue)';
    case 'En réparation':
    case 'Réparation':
      return 'var(--amber)';
    case 'En attente pièces':
      return 'var(--cyan)';
    case 'Prêt':
      return 'var(--green)';
    case 'Sorti':
      return 'var(--muted)';
    case 'Révision':
      return 'var(--purple)';
    case 'Entretien rapide':
      return 'var(--green)';
    case 'Urgent':
      return 'var(--red)';
    case 'Haute':
      return 'var(--red)';
    case 'Normale':
      return 'var(--amber)';
    case 'Basse':
      return 'var(--muted)';
    default:
      return 'var(--muted)';
  }
}

export function statutBg(s: string): string {
  const c = statutColor(s);
  if (c === 'var(--red)') return 'var(--red-dim)';
  if (c === 'var(--green)') return 'var(--green-dim)';
  if (c === 'var(--amber)') return 'var(--amber-dim)';
  if (c === 'var(--blue)') return 'var(--blue-dim)';
  if (c === 'var(--purple)') return 'var(--purple-dim)';
  if (c === 'var(--cyan)') return 'var(--cyan-dim)';
  return 'var(--ink-3)';
}

export function calcHours(p: Pointage): number {
  if (!p.arrivee) return 0;
  const end = p.depart || NOW();
  const [aH, aM] = p.arrivee.split(':').map(Number);
  const [dH, dM] = end.split(':').map(Number);
  let mins = dH * 60 + dM - (aH * 60 + aM);
  if (mins < 0) mins += 24 * 60;
  return mins / 60;
}

export function vehiculeMontant(v: Vehicule): number {
  if (v.montant && v.montant > 0) return v.montant;
  return 0;
}

export function activeVehicules(d: AppData): Vehicule[] {
  return d.vehicules.filter((v) => v.statut !== 'Sorti');
}

// --- Avancement automatique des véhicules ---------------------------------
// L'avancement n'est plus cliqué manuellement par l'atelier : il est recalculé
// automatiquement à chaque événement qui concerne le véhicule (diagnostic posé,
// intervention enregistrée, tâche terminée, pièce indisponible en stock...).
export function computeVehiculeProgress(v: Vehicule, data: AppData): { avancement: number; statut: string } {
  if (v.statut === 'Sorti') return { avancement: 100, statut: 'Sorti' };

  const diags = data.diagnostics.filter((d) => d.immat === v.immat);
  const interventions = data.interventions.filter((i) => i.immat === v.immat);
  const taches = data.taches.filter((t) => t.immat === v.immat);

  const needsDiagnostic = v.type === 'Diagnostic' || v.type === 'Réparation';

  let score = 10; // entrée enregistrée
  if (!needsDiagnostic || diags.length > 0) score += 25; // diagnostic posé (ou non requis)

  if (taches.length > 0) {
    const done = taches.filter((t) => t.statut === 'Terminée').length;
    score += Math.round((done / taches.length) * 45);
  } else {
    score += Math.min(45, interventions.length * 20); // travail réalisé, sans tâches formelles
  }

  // Si le dernier diagnostic pointe vers des pièces en rupture et qu'aucune
  // intervention n'a encore été réalisée, le dossier reste bloqué "en attente pièces".
  const lastDiag = diags[0];
  const blockedByStock = !!lastDiag
    && interventions.length === 0
    && suggestPartsForDiagnostic(lastDiag.codes, lastDiag.systemes, data.stockData).some((p) => p.qty === 0);

  if (blockedByStock) {
    return { avancement: Math.min(score, 55), statut: 'En attente pièces' };
  }

  const diagnosticOk = !needsDiagnostic || diags.length > 0;
  const tachesOk = taches.length === 0 || taches.every((t) => t.statut === 'Terminée');
  const travailFait = taches.length > 0 || interventions.length > 0 || v.type === 'Entretien rapide';

  if (diagnosticOk && tachesOk && travailFait) score = 100;

  score = Math.max(10, Math.min(100, score));
  const statut = score >= 100 ? 'Prêt' : v.statut === 'En attente pièces' || v.statut === 'Prêt' ? 'En réparation' : v.statut;
  return { avancement: score, statut };
}

export function recalcVehiculeProgress(prev: AppData, immat: string): AppData {
  return {
    ...prev,
    vehicules: prev.vehicules.map((v) => {
      if (v.immat !== immat || v.statut === 'Sorti') return v;
      const { avancement, statut } = computeVehiculeProgress(v, prev);
      return { ...v, avancement, statut };
    }),
  };
}

export function daysSince(dateStr: string): number {
  const d = new Date(dateStr);
  const now = new Date();
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('fr-BE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('fr-BE', {
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return dateStr;
  }
}
