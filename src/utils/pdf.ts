import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Devis, Vehicule, AppData, Technicien, Pointage } from '../types';
import { EUR, calcHours, formatDate } from '../utils';

const INK = '#0f172a';
const INK2 = '#1e293b';
const AMBER = '#f59e0b';
const AMBER_D = '#d97706';
const MUTED = '#64748b';
const LINE = '#e2e8f0';
const LIGHT = '#f8fafc';

function header(doc: jsPDF, title: string, ref: string, dateStr: string) {
  doc.setFillColor(INK);
  doc.rect(0, 0, 210, 38, 'F');
  doc.setFillColor(AMBER);
  doc.rect(0, 38, 210, 2, 'F');
  doc.setTextColor('#ffffff');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('CARTRACK', 14, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(AMBER);
  doc.text('ATELIER PRO', 14, 25);
  doc.setTextColor('#94a3b8');
  doc.setFontSize(7);
  doc.text('Rue de la Louvière 12, 6060 Gilly — Tél: +32 470 55 00 00', 14, 31);
  doc.text('contact@cartrack.be — TVA: BE0123.456.789', 14, 34.5);

  doc.setTextColor('#ffffff');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, 196, 20, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(AMBER);
  doc.text(ref, 196, 27, { align: 'right' });
  doc.setTextColor('#94a3b8');
  doc.setFontSize(8);
  doc.text(dateStr, 196, 33, { align: 'right' });
}

function footer(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFillColor(INK);
    doc.rect(0, 285, 210, 12, 'F');
    doc.setTextColor('#94a3b8');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('CARTRACK Atelier Pro — Document généré automatiquement', 14, 292);
    doc.text(`Page ${i} / ${pageCount}`, 196, 292, { align: 'right' });
  }
}

function infoBlock(doc: jsPDF, y: number, label: string, lines: string[], x = 14, w = 90) {
  doc.setFillColor(LIGHT);
  doc.roundedRect(x, y, w, 22 + lines.length * 5, 3, 3, 'F');
  doc.setTextColor(AMBER_D);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text(label.toUpperCase(), x + 4, y + 6);
  doc.setTextColor(INK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  lines.forEach((l, i) => doc.text(l, x + 4, y + 13 + i * 5));
}

export function generateDevisPDF(devis: Devis, vehicule: Vehicule | undefined) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const dateStr = new Date(devis.date).toLocaleDateString('fr-BE');
  header(doc, 'DEVIS', devis.id, dateStr);

  let y = 50;
  infoBlock(doc, y, 'Client', [
    devis.client,
    vehicule?.tel || '—',
    vehicule?.email || '—',
  ], 14, 88);
  infoBlock(doc, y, 'Véhicule', [
    vehicule ? vehicule.model : '—',
    `Immat: ${devis.immat}`,
    vehicule ? `Année: ${vehicule.annee}` : '',
    vehicule ? `KM: ${vehicule.km.toLocaleString('fr-BE')}` : '',
  ], 108, 88);

  y = 82;
  const ops = devis.ops.split(',').map((o) => o.trim());
  const mo = devis.mo;
  const pieces = devis.pieces;
  const tva = (mo + pieces) * 0.21;
  const total = mo + pieces + tva;

  autoTable(doc, {
    startY: y,
    head: [['#', 'Désignation des prestations', 'Montant']],
    body: [
      ...ops.map((o, i) => [String(i + 1), o, '']),
      ['', 'Main d\'œuvre', EUR(mo)],
      ['', 'Pièces et fournitures', EUR(pieces)],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: AMBER, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { textColor: INK, fontSize: 9, cellPadding: 3 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 130 },
      2: { cellWidth: 50, halign: 'right', textColor: INK2, fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // @ts-expect-error lastAutoTable is injected by the plugin
  y = doc.lastAutoTable.finalY + 8;

  doc.setFillColor(LIGHT);
  doc.roundedRect(120, y, 76, 34, 3, 3, 'F');
  doc.setFontSize(9);
  doc.setTextColor(MUTED);
  doc.text('Sous-total HTVA', 124, y + 7);
  doc.text('TVA (21%)', 124, y + 14);
  doc.setTextColor(INK);
  doc.setFont('helvetica', 'bold');
  doc.text(EUR(mo + pieces), 192, y + 7, { align: 'right' });
  doc.text(EUR(tva), 192, y + 14, { align: 'right' });
  doc.setDrawColor(AMBER);
  doc.setLineWidth(0.5);
  doc.line(124, y + 17, 192, y + 17);
  doc.setTextColor(AMBER_D);
  doc.setFontSize(11);
  doc.text('TOTAL TTC', 124, y + 24);
  doc.setFontSize(13);
  doc.text(EUR(total), 192, y + 24, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(MUTED);
  doc.text(
    `Devis valable 30 jours. Accompte de 30% demandé à la commande. ${devis.statut === 'Payé' ? 'Document payé — merci de votre confiance.' : 'Règlement à réception de la facture.'}`,
    14,
    y + 30
  );

  // Status badge
  doc.setFillColor(devis.statut === 'Payé' ? '#dcfce7' : devis.statut === 'Accepté' ? '#fef3c7' : '#e0e7ff');
  doc.roundedRect(14, y + 4, 28, 8, 2, 2, 'F');
  doc.setTextColor(devis.statut === 'Payé' ? '#15803d' : devis.statut === 'Accepté' ? AMBER_D : '#4338ca');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(devis.statut.toUpperCase(), 28, y + 9.5, { align: 'center' });

  footer(doc);
  doc.save(`Devis_${devis.id}.pdf`);
}

export function generateSalaryPDF(
  tech: Technicien,
  period: string,
  pointages: Pointage[],
  gross: number,
  hours: number,
  overtime: number,
  rate: number,
  interventionHours = 0,
  prime = 0
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const [year, month] = period.split('-');
  const monthName = new Date(Number(year), Number(month) - 1).toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' });
  header(doc, 'FICHE DE PAIE', `#${tech.id}-${period}`, monthName);

  let y = 50;
  infoBlock(doc, y, 'Employé', [tech.nom, tech.role, tech.tel], 14, 88);
  infoBlock(doc, y, 'Période', [
    monthName,
    `Taux horaire: ${EUR(rate)}`,
    `Heures normales: 35h/semaine`,
  ], 108, 88);

  y = 82;
  const deductions = gross * 0.13;
  const net = gross - deductions;

  autoTable(doc, {
    startY: y,
    head: [['Date', 'Arrivée', 'Départ', 'Heures', 'Statut']],
    body: pointages.map((p) => [
      formatDate(p.date),
      p.arrivee || '—',
      p.depart || '—',
      calcHours(p).toFixed(2) + 'h',
      p.statut,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: AMBER, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { textColor: INK, fontSize: 8, cellPadding: 2.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      4: { halign: 'center' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // @ts-expect-error
  y = doc.lastAutoTable.finalY + 10;

  const boxH = prime > 0 ? 56 : 42;
  doc.setFillColor(LIGHT);
  doc.roundedRect(120, y, 76, boxH, 3, 3, 'F');
  doc.setFontSize(9);
  doc.setTextColor(MUTED);
  doc.text('Heures de présence', 124, y + 7);
  doc.text('Dont heures sup.', 124, y + 14);
  let lineY = y + 21;
  if (prime > 0) {
    doc.text('Heures intervention', 124, lineY);
    doc.setTextColor(INK);
    doc.setFont('helvetica', 'bold');
    doc.text(`${interventionHours.toFixed(1)}h`, 192, lineY, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(MUTED);
    lineY += 7;
    doc.text('Prime performance', 124, lineY);
    doc.setTextColor(INK);
    doc.setFont('helvetica', 'bold');
    doc.text(EUR(prime), 192, lineY, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(MUTED);
    lineY += 7;
  }
  doc.text('Brut imposable', 124, lineY);
  lineY += 7;
  doc.text('Cotisations (13%)', 124, lineY);
  doc.setTextColor(INK);
  doc.setFont('helvetica', 'bold');
  doc.text(`${hours.toFixed(1)}h`, 192, y + 7, { align: 'right' });
  doc.text(`${overtime.toFixed(1)}h`, 192, y + 14, { align: 'right' });
  doc.text(EUR(gross), 192, lineY - 7, { align: 'right' });
  doc.text(`-${EUR(deductions)}`, 192, lineY, { align: 'right' });
  doc.setDrawColor(AMBER);
  doc.setLineWidth(0.5);
  doc.line(124, lineY + 3, 192, lineY + 3);
  doc.setTextColor(AMBER_D);
  doc.setFontSize(11);
  doc.text('NET À PAYER', 124, lineY + 10);
  doc.setFontSize(13);
  doc.text(EUR(net), 192, lineY + 10, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(MUTED);
  doc.text(
    'Document confidentiel — à conserver. Les cotisations sociales sont estimées à 13% du brut.',
    14,
    lineY + 10
  );

  footer(doc);
  doc.save(`Fiche_paie_${tech.nom.replace(/\s/g, '_')}_${period}.pdf`);
}
