// services/exportService.js
/**
 * Génération des exports de réservations au format Excel (xlsx) et PDF.
 */
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const { formatDateFr, formatHeure } = require('../utils/dateUtils');

const STATUT_LABELS = {
  en_attente: 'En attente',
  validee: 'Validée',
  refusee: 'Refusée',
  annulee: 'Annulée'
};

const COLONNES = [
  { en_tete: 'ID', largeur: 8 },
  { en_tete: 'Utilisateur', largeur: 28 },
  { en_tete: 'Salle', largeur: 28 },
  { en_tete: 'Date', largeur: 26 },
  { en_tete: 'Début', largeur: 10 },
  { en_tete: 'Fin', largeur: 10 },
  { en_tete: 'Objet', largeur: 36 },
  { en_tete: 'Participants', largeur: 12 },
  { en_tete: 'Statut', largeur: 14 }
];

function ligneReservation(r) {
  return [
    r.id,
    `${r.utilisateur_prenom || ''} ${r.utilisateur_nom || ''}`.trim(),
    r.salle_nom || '',
    formatDateFr(r.date),
    formatHeure(r.heure_debut),
    formatHeure(r.heure_fin),
    r.objet || '',
    r.nb_participants,
    STATUT_LABELS[r.statut] || r.statut
  ];
}

class ExportService {
  /**
   * Génère un classeur Excel et retourne un Buffer.
   * @param {Array} reservations
   * @returns {Promise<Buffer>}
   */
  async genererExcel(reservations) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SIGES-MINPOSTEL';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Réservations');
    sheet.columns = COLONNES.map((c) => ({ header: c.en_tete, width: c.largeur }));

    // Style de l'en-tête
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2A5298' }
    };

    reservations.forEach((r) => sheet.addRow(ligneReservation(r)));

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  /**
   * Génère un document PDF et retourne un Buffer.
   * @param {Array} reservations
   * @returns {Promise<Buffer>}
   */
  genererPdf(reservations) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 30 });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Titre
      doc.fontSize(16).fillColor('#2a5298').text('SIGES-MINPOSTEL — Réservations', { align: 'center' });
      doc.moveDown(0.3);
      doc.fontSize(9).fillColor('#666').text(`Généré le ${formatDateFr(new Date())} — ${reservations.length} réservation(s)`, {
        align: 'center'
      });
      doc.moveDown(1);

      const largeurs = [30, 110, 110, 130, 45, 45, 150, 50, 60];
      const enTetes = ['ID', 'Utilisateur', 'Salle', 'Date', 'Début', 'Fin', 'Objet', 'Part.', 'Statut'];
      const startX = doc.page.margins.left;
      let y = doc.y;

      const dessinerLigne = (cells, { bold = false } = {}) => {
        let x = startX;
        doc.fontSize(8).fillColor('#000').font(bold ? 'Helvetica-Bold' : 'Helvetica');
        cells.forEach((cell, i) => {
          doc.text(String(cell ?? ''), x + 2, y + 2, { width: largeurs[i] - 4, ellipsis: true });
          x += largeurs[i];
        });
        y += 18;
      };

      // En-tête du tableau
      doc.rect(startX, y, largeurs.reduce((a, b) => a + b, 0), 18).fill('#e8f0fa');
      dessinerLigne(enTetes, { bold: true });

      // Lignes
      reservations.forEach((r) => {
        if (y > doc.page.height - doc.page.margins.bottom - 20) {
          doc.addPage();
          y = doc.page.margins.top;
        }
        dessinerLigne(ligneReservation(r));
      });

      doc.end();
    });
  }
}

module.exports = new ExportService();
