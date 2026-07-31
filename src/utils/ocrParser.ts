// Parses raw OCR text from a carte grise (vehicle registration certificate)
// Supports Belgian and common European formats.
// Fields are extracted using regex patterns and field-label proximity heuristics.

export interface CarteGriseData {
  immat: string;
  chassis: string;
  model: string;
  marque: string;
  annee: string;
  km: string;
  carb: string;
  bvt: string;
  puissance: string;
  cylindree: string;
  couleur: string;
  ptac: string;
  /** Nom complet brut du titulaire tel que lu sur le document (conservé pour affichage/historique). */
  client: string;
  /** Prénom du titulaire, isolé du nom pour remplir directement la fiche client sans ressaisie. */
  prenom: string;
  /** Nom de famille du titulaire, isolé du prénom pour remplir directement la fiche client. */
  nom: string;
  raw: string;
  confidence: number;
}

const EMPTY: Omit<CarteGriseData, 'raw' | 'confidence'> = {
  immat: '', chassis: '', model: '', marque: '', annee: '', km: '',
  carb: '', bvt: '', puissance: '', cylindree: '', couleur: '', ptac: '', client: '', prenom: '', nom: '',
};

/**
 * Sépare une chaîne "titulaire" en prénom/nom.
 * Les cartes grises belges/européennes présentent souvent le nom en MAJUSCULES et le
 * prénom en casse normale, ou "NOM, Prénom". À défaut d'indice de format, on retombe
 * sur l'heuristique "premier mot = prénom, reste = nom".
 */
function splitFullName(raw: string): { prenom: string; nom: string } {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return { prenom: '', nom: '' };

  // Format "NOM, Prénom"
  if (cleaned.includes(',')) {
    const [left, right] = cleaned.split(',').map((s) => s.trim());
    if (left && right) return { prenom: right, nom: left };
  }

  const words = cleaned.split(' ').filter(Boolean);
  if (words.length === 1) return { prenom: '', nom: words[0] };

  // Si certains mots sont intégralement en majuscules (NOM) et d'autres non (Prénom),
  // on s'appuie sur cet indice plutôt que sur la position dans la chaîne.
  const isAllCaps = (w: string) => w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
  const allCapsWords = words.filter(isAllCaps);
  if (allCapsWords.length > 0 && allCapsWords.length < words.length) {
    const nomParts = words.filter(isAllCaps).map((w) => w.charAt(0) + w.slice(1).toLowerCase());
    const prenomParts = words.filter((w) => !isAllCaps(w));
    return { prenom: prenomParts.join(' '), nom: nomParts.join(' ') };
  }

  // Heuristique par défaut : premier mot = prénom, reste = nom.
  return { prenom: words[0], nom: words.slice(1).join(' ') };
}

// Belgian plate: 1-ABC-123 or ABC-123-D or 123-ABC-4 or 1ABC123 (new electric)
const BE_PLATE = /\b(\d{1,3}-?[A-Z]{1,3}-?\d{1,3}|[A-Z]{1,3}-?\d{1,3}-?[A-Z]|[A-Z]{1,2}-?\d{3}-?[A-Z])\b/;
// VIN/Chassis: 17 chars alphanumeric (not I/O/Q/U/Z), often preceded by "VIN" or "Châssis"
const VIN = /\b([A-HJ-NPR-Z0-9]{17})\b/i;
// Year: 1900-2099
const YEAR = /\b(19[5-9]\d|20[0-4]\d)\b/;
// Kilometrage: number followed by "km"
const KM = /(\d[\d\s.]{2,8})\s*km/i;

const FUEL_MAP: Record<string, string> = {
  'diesel': 'Diesel', 'essence': 'Essence', 'petrol': 'Essence', 'benzine': 'Essence',
  'hybrid': 'Hybride', 'hybride': 'Hybride', 'electrique': 'Électrique', 'electric': 'Électrique',
  'elec': 'Électrique', 'lpg': 'LPG', 'cng': 'CNG', 'gpl': 'LPG',
};

const GEAR_MAP: Record<string, string> = {
  'manuelle': 'Manuelle', 'manuel': 'Manuelle', 'manual': 'Manuelle',
  'automatique': 'Automatique', 'auto': 'Automatique', 'automatic': 'Automatique',
  'dsg': 'DSG / PDK', 'pdk': 'DSG / PDK', 'cvt': 'CVT',
};

function findNearby(lines: string[], anchorIdx: number, maxDist: number): string {
  for (let i = anchorIdx + 1; i <= Math.min(lines.length - 1, anchorIdx + maxDist); i++) {
    const v = lines[i].replace(/[|:\-]/g, '').trim();
    if (v.length > 1) return v;
  }
  return '';
}

function findByLabel(lines: string[], labels: string[]): { value: string; idx: number } {
  for (let i = 0; i < lines.length; i++) {
    const lower = lines[i].toLowerCase();
    for (const label of labels) {
      if (lower.includes(label)) {
        // Try same line after label, or next line
        const after = lines[i].split(/[:\-|]\s*/).slice(1).join(' ').trim();
        if (after && after.length > 1) return { value: after, idx: i };
        const nearby = findNearby(lines, i, 2);
        if (nearby) return { value: nearby, idx: i };
      }
    }
  }
  return { value: '', idx: -1 };
}

export function parseCarteGrise(rawText: string): CarteGriseData {
  const text = rawText.replace(/\r/g, '');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const fullText = lines.join(' ');

  const result: Omit<CarteGriseData, 'raw' | 'confidence'> = { ...EMPTY };
  let fieldsFound = 0;
  const totalFields = 8;

  // Immatriculation
  const plateMatch = fullText.match(BE_PLATE);
  if (plateMatch) {
    result.immat = plateMatch[1].replace(/\s/g, '-').replace(/-+/g, '-');
    fieldsFound++;
  } else {
    const labeled = findByLabel(lines, ['immatriculation', 'plaque', 'immat', 'a.', 'registrierung']);
    if (labeled.value) {
      result.immat = labeled.value;
      fieldsFound++;
    }
  }

  // Châssis / VIN
  const vinMatch = fullText.match(VIN);
  if (vinMatch) {
    result.chassis = vinMatch[1].toUpperCase();
    fieldsFound++;
  } else {
    const labeled = findByLabel(lines, ['chassis', 'vin', 'numéro de série', 'seriennummer', 'e.']);
    if (labeled.value && /^[A-HJ-NPR-Z0-9]{14,17}$/i.test(labeled.value)) {
      result.chassis = labeled.value.toUpperCase();
      fieldsFound++;
    }
  }

  // Marque
  const marqueLabels = ['marque', 'merk', 'brand', 'd.1', 'd1'];
  const marqueLabeled = findByLabel(lines, marqueLabels);
  if (marqueLabeled.value) {
    result.marque = marqueLabeled.value.replace(/\d+/g, '').trim();
    fieldsFound++;
  }

  // Modèle / Type
  const modeleLabeled = findByLabel(lines, ['modèle', 'model', 'type', 'variante', 'd.2', 'd.3', 'd2', 'd3']);
  if (modeleLabeled.value) {
    result.model = modeleLabeled.value;
    fieldsFound++;
  }
  // If no model but marque found, use marque as model base
  if (!result.model && result.marque) {
    result.model = result.marque;
  }

  // Année (premier mise en circulation)
  const yearMatch = fullText.match(YEAR);
  if (yearMatch) {
    result.annee = yearMatch[1];
    fieldsFound++;
  } else {
    const dateLabeled = findByLabel(lines, ['première', 'eerste', 'mise en circulation', 'inschrijving', 'b.', 'b']);
    if (dateLabeled.value) {
      const ym = dateLabeled.value.match(YEAR);
      if (ym) { result.annee = ym[1]; fieldsFound++; }
    }
  }

  // Kilométrage
  const kmMatch = fullText.match(KM);
  if (kmMatch) {
    result.km = kmMatch[1].replace(/[\s.]/g, '');
    fieldsFound++;
  }

  // Carburant
  const carbLabeled = findByLabel(lines, ['carburant', 'brandstof', 'fuel', 'p.3', 'p3']);
  if (carbLabeled.value) {
    const key = carbLabeled.value.toLowerCase();
    for (const [k, v] of Object.entries(FUEL_MAP)) {
      if (key.includes(k)) { result.carb = v; break; }
    }
  }
  if (!result.carb) {
    const lower = fullText.toLowerCase();
    for (const [k, v] of Object.entries(FUEL_MAP)) {
      if (lower.includes(k)) { result.carb = v; break; }
    }
  }
  if (result.carb) fieldsFound++;

  // Boîte de vitesses
  const bvtLabeled = findByLabel(lines, ['boîte', 'versnellingsbak', 'transmission', 'gearbox', 'gear']);
  if (bvtLabeled.value) {
    const key = bvtLabeled.value.toLowerCase();
    for (const [k, v] of Object.entries(GEAR_MAP)) {
      if (key.includes(k)) { result.bvt = v; break; }
    }
  }
  if (!result.bvt) {
    const lower = fullText.toLowerCase();
    for (const [k, v] of Object.entries(GEAR_MAP)) {
      if (lower.includes(k)) { result.bvt = v; break; }
    }
  }

  // Puissance (kW or ch)
  const powerMatch = fullText.match(/(\d{2,4})\s*(?:kw|ch|cv|pk)/i);
  if (powerMatch) result.puissance = powerMatch[1];

  // Cylindrée (cc or cm³)
  const cylMatch = fullText.match(/(\d{3,5})\s*(?:cc|cm3|cm³)/i);
  if (cylMatch) result.cylindree = cylMatch[1];

  // Couleur
  const colorLabeled = findByLabel(lines, ['couleur', 'kleur', 'color', 'couleur de la carrosserie']);
  if (colorLabeled.value) {
    const colors = ['noir', 'blanc', 'gris', 'rouge', 'bleu', 'vert', 'jaune', 'orange', 'marron', 'beige', 'argent', 'anthracite', 'black', 'white', 'grey', 'gray', 'red', 'blue', 'green', 'silver'];
    const lower = colorLabeled.value.toLowerCase();
    if (colors.some((c) => lower.includes(c))) result.couleur = colorLabeled.value;
  }

  // PTAC
  const ptacMatch = fullText.match(/(\d{3,5})\s*(?:kg|tonnes|ton)/i);
  if (ptacMatch) result.ptac = ptacMatch[1];

  // Client / titulaire — on essaie d'abord de lire nom et prénom séparément (champs
  // C.1/C.1.1 distincts sur la plupart des cartes grises), puis on retombe sur une
  // ligne "titulaire" combinée que l'on sépare automatiquement en prénom/nom pour
  // que la fiche client se remplisse sans que le mécano doive retaper quoi que ce soit.
  const nomLabeled = findByLabel(lines, ['nom du titulaire', 'nom de famille', 'achternaam', 'c.1.1', 'c1.1']);
  const prenomLabeled = findByLabel(lines, ['prénom', 'prenom', 'voornaam', 'first name', 'c.1.2', 'c1.2']);
  if (nomLabeled.value && prenomLabeled.value) {
    result.nom = nomLabeled.value.replace(/\d+/g, '').trim();
    result.prenom = prenomLabeled.value.replace(/\d+/g, '').trim();
    result.client = `${result.prenom} ${result.nom}`.trim();
  } else {
    const clientLabeled = findByLabel(lines, ['titulaire', 'propriétaire', 'houder', 'eigenaar', 'naam', 'nom', 'c.1', 'c1']);
    if (clientLabeled.value) {
      result.client = clientLabeled.value.replace(/\d+/g, '').trim();
      const split = splitFullName(result.client);
      result.prenom = split.prenom;
      result.nom = split.nom;
    }
  }
  if (result.client || result.nom) fieldsFound++;

  const confidence = Math.min(1, fieldsFound / totalFields);

  return { ...result, raw: rawText, confidence };
}
