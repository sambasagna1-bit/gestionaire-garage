export type PageId =
  | 'dashboard'
  | 'flux'
  | 'cameras'
  | 'diagnostic'
  | 'interventions'
  | 'taches'
  | 'pointage'
  | 'performance'
  | 'salaire'
  | 'finances'
  | 'alertes'
  | 'clients'
  | 'devis'
  | 'stock'
  | 'comptes';

export type Theme = 'dark' | 'light';

export interface Vehicule {
  id: number;
  immat: string;
  chassis: string;
  model: string;
  annee: number;
  km: number;
  carb: string;
  bvt: string;
  client: string;
  tel: string;
  email: string;
  motif: string;
  type: string;
  prio: string;
  tech: string;
  entree: string;
  delai: string;
  statut: string;
  carburant_niv: string;
  cles: string;
  obs: string;
  avancement: number;
  obd_codes: string[];
  travaux: string[];
  montant: number;
  kmSortie: number | null;
  sortie: string | null;
  next_maintenance: string | null;
}

export interface Diagnostic {
  id: number;
  immat: string;
  model: string;
  codes: string;
  systemes: string;
  gravite: string;
  tech: string;
  date: string;
  note: string;
}

export interface Intervention {
  id: number;
  immat: string;
  model: string;
  op: string;
  pieces: string;
  temps: number;
  tech: string;
  date: string;
  mo: number;
  cout_pieces: number;
  total: number;
}

export interface Client {
  id: number;
  prenom: string;
  nom: string;
  tel: string;
  email: string;
  adresse: string;
  visites: number;
  dernier: string;
  total: number;
  vehs: string[];
}

export interface Devis {
  id: string;
  client: string;
  immat: string;
  ops: string;
  mo: number;
  pieces: number;
  statut: string;
  paiement: string;
  date: string;
}

export interface StockItem {
  id: number;
  ref: string;
  nom: string;
  cat: string;
  qty: number;
  min: number;
  fourn: string;
  pu: number;
  empl: string;
}

export interface Technicien {
  id: number;
  nom: string;
  role: string;
  tel: string;
  type: 'admin' | 'mecano';
  motDePasse: string;
}

export interface Pointage {
  id: number;
  techId: number;
  date: string;
  arrivee: string | null;
  depart: string | null;
  statut: 'Présent' | 'Retard' | 'Absent' | 'Congé';
}

export interface Tache {
  id: number;
  titre: string;
  immat: string;
  techId: number;
  priorite: 'Basse' | 'Normale' | 'Haute';
  statut: 'À faire' | 'En cours' | 'Terminée';
  desc: string;
  echeance: string;
  assignePar: number;
  dateCreation: string;
}

export interface SalarySettings {
  baseRate: number;
  overtimeThreshold: number;
  overtimeMultiplier: number;
  techRates: Record<number, number>;
  performanceBonusRate: number;
}

export interface SalaryPeriodEntry {
  status: string;
  gross: number;
  hours: number;
  overtimeHours: number;
  interventionHours?: number;
  prime?: number;
}

export interface CameraConfig {
  id: number;
  nom: string;
  zone: string;
  url: string;
  type: 'webcam' | 'ip';
  active: boolean;
}

export interface AppData {
  vehicules: Vehicule[];
  diagnostics: Diagnostic[];
  interventions: Intervention[];
  clients: Client[];
  devisData: Devis[];
  stockData: StockItem[];
  techniciens: Technicien[];
  pointages: Pointage[];
  taches: Tache[];
  nextId: number;
  nextPointageId: number;
  nextTacheId: number;
  activeTechId: number | null;
  salarySettings: SalarySettings;
  salaryHistory: Record<string, Record<number, SalaryPeriodEntry>>;
  cameras: CameraConfig[];
}
