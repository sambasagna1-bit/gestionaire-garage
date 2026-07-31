import type { PageId } from '../types';

interface NavItem {
  id: PageId;
  label: string;
  icon: string;
  group?: string;
  adminOnly?: boolean;
  /** Pages accessibles aux mécanos : leur périmètre métier uniquement (tâches, pointage, diagnostic). */
  mecanoAllowed?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: 'LayoutDashboard', group: 'Pilotage', adminOnly: true },
  // Un mécano doit pouvoir enregistrer/scanner l'entrée d'un véhicule lui-même,
  // sans dépendre d'un admin — la page reste donc accessible aux deux profils.
  { id: 'flux', label: 'Flux véhicules', icon: 'CarFront', group: 'Pilotage', mecanoAllowed: true },
  { id: 'cameras', label: 'Caméras garage', icon: 'Video', group: 'Pilotage', adminOnly: true },
  { id: 'diagnostic', label: 'Diagnostics', icon: 'Stethoscope', group: 'Atelier', mecanoAllowed: true },
  { id: 'interventions', label: 'Interventions', icon: 'Wrench', group: 'Atelier', adminOnly: true },
  { id: 'taches', label: 'Tâches atelier', icon: 'ListChecks', group: 'Atelier', mecanoAllowed: true },
  { id: 'pointage', label: 'Pointage', icon: 'Clock', group: 'Atelier', mecanoAllowed: true },
  { id: 'performance', label: 'Performance', icon: 'Gauge', group: 'Atelier', adminOnly: true },
  { id: 'salaire', label: 'Salaires', icon: 'Wallet', group: 'Atelier', adminOnly: true },
  { id: 'finances', label: 'Finances', icon: 'Euro', group: 'Gestion', adminOnly: true },
  { id: 'alertes', label: 'Alertes', icon: 'Bell', group: 'Gestion', adminOnly: true },
  { id: 'clients', label: 'Clients', icon: 'Users', group: 'Gestion', adminOnly: true },
  { id: 'devis', label: 'Devis', icon: 'FileText', group: 'Gestion', adminOnly: true },
  { id: 'stock', label: 'Stock pièces', icon: 'Package', group: 'Gestion', adminOnly: true },
  { id: 'comptes', label: 'Comptes utilisateurs', icon: 'UserCog', group: 'Gestion', adminOnly: true },
];

/** Un mécano ne voit et n'accède qu'à son périmètre métier : entrée véhicule/scan, tâches, pointage, diagnostic. */
export function canAccessPage(pageId: PageId, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  const item = NAV_ITEMS.find((n) => n.id === pageId);
  return !!item?.mecanoAllowed;
}

export const PAGE_META: Record<PageId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Tableau de bord', subtitle: "Vue d'ensemble de l'atelier en temps réel" },
  flux: { title: 'Flux des véhicules', subtitle: 'Suivi des véhicules entrants et sortants' },
  cameras: { title: 'Caméras garage', subtitle: 'Surveillance en direct des zones de travail' },
  diagnostic: { title: 'Diagnostics OBD', subtitle: 'Codes défauts et analyses techniques' },
  interventions: { title: 'Interventions', subtitle: 'Historique des opérations réalisées' },
  taches: { title: 'Tâches atelier', subtitle: 'Assignation et suivi des tâches' },
  pointage: { title: 'Pointage', subtitle: 'Présence et horaires des techniciens' },
  performance: { title: 'Performance', subtitle: 'Indicateurs de productivité' },
  salaire: { title: 'Salaires', subtitle: 'Calcul et gestion des rémunérations' },
  finances: { title: 'Finances', subtitle: 'Revenus, charges et rentabilité' },
  alertes: { title: 'Alertes', subtitle: 'Notifications et échéances critiques' },
  clients: { title: 'Clients', subtitle: 'Base clients et historique' },
  devis: { title: 'Devis', subtitle: 'Estimations et factures' },
  stock: { title: 'Stock pièces', subtitle: 'Inventaire et réapprovisionnement' },
  comptes: { title: 'Comptes utilisateurs', subtitle: 'Ajout et suppression des comptes admin et mécanos' },
};
