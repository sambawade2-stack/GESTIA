import { jsPDF } from 'jspdf';

interface OccupantData {
  nom: string;
  loyer: number;
  unite?: string;
  dateEntree: string;
  bien?: string;
  adresse?: string;
  telephone?: string;
  email?: string;
  montantCaution?: number;
  agencyName?: string; // Nom de l'agence (par défaut "GESTIA")
}

export function generateOccupantPDF(occupantData: OccupantData): void {
  // Créer un nouveau document PDF
  const doc = new jsPDF();

  // Couleurs
  const primaryColor = [0, 71, 171]; // #0047AB en RGB
  const textColor = [55, 65, 81]; // gray-700 en RGB

  // En-tête avec le nom de l'agence
  const agencyName = occupantData.agencyName || 'GESTIA';
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 40, 'F'); // Rectangle bleu en haut

  doc.setTextColor(255, 255, 255); // Texte blanc
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.text(agencyName, 105, 25, { align: 'center' });

  // Sous-titre
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Gestion Immobilière', 105, 35, { align: 'center' });

  // Réinitialiser la couleur du texte
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);

  // Position de départ pour le contenu
  let yPosition = 60;

  // Titre du document
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Détails du Bail', 105, yPosition, { align: 'center' });
  yPosition += 15;

  // Ligne de séparation
  doc.setDrawColor(200, 200, 200);
  doc.line(20, yPosition, 190, yPosition);
  yPosition += 15;

  // Informations du locataire
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Informations du Locataire', 20, yPosition);
  yPosition += 10;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  
  // Nom
  doc.setFont('helvetica', 'bold');
  doc.text('Nom complet:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(occupantData.nom, 70, yPosition);
  yPosition += 8;

  // Téléphone
  if (occupantData.telephone) {
    doc.setFont('helvetica', 'bold');
    doc.text('Téléphone:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(occupantData.telephone, 70, yPosition);
    yPosition += 8;
  }

  // Email
  if (occupantData.email) {
    doc.setFont('helvetica', 'bold');
    doc.text('Email:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(occupantData.email, 70, yPosition);
    yPosition += 8;
  }

  yPosition += 5;

  // Informations du bien
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Informations du Bien', 20, yPosition);
  yPosition += 10;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  // Bien
  if (occupantData.bien) {
    doc.setFont('helvetica', 'bold');
    doc.text('Bien:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(occupantData.bien, 70, yPosition);
    yPosition += 8;
  }

  // Unité
  if (occupantData.unite) {
    doc.setFont('helvetica', 'bold');
    doc.text('Unité:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(occupantData.unite, 70, yPosition);
    yPosition += 8;
  }

  // Adresse
  if (occupantData.adresse) {
    doc.setFont('helvetica', 'bold');
    doc.text('Adresse:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    const adresseLines = doc.splitTextToSize(occupantData.adresse, 120);
    doc.text(adresseLines, 70, yPosition);
    yPosition += adresseLines.length * 5;
  }

  yPosition += 5;

  // Informations financières
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Informations Financières', 20, yPosition);
  yPosition += 10;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  // Loyer mensuel
  doc.setFont('helvetica', 'bold');
  doc.text('Loyer mensuel:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  const loyerFormate = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(occupantData.loyer).replace(/\u202F/g, ' ') + ' FCFA';
  doc.text(loyerFormate, 70, yPosition);
  yPosition += 8;

  // Date d'entrée
  doc.setFont('helvetica', 'bold');
  doc.text('Date d\'entrée:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  const dateEntree = new Date(occupantData.dateEntree);
  const dateFormatee = dateEntree.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  doc.text(dateFormatee, 70, yPosition);
  yPosition += 15;

  // Section Caution
  if (occupantData.montantCaution !== undefined && occupantData.montantCaution > 0) {
    // Ligne de séparation
    doc.setDrawColor(200, 200, 200);
    doc.line(20, yPosition, 190, yPosition);
    yPosition += 10;

    // Titre de la section Caution
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Caution', 20, yPosition);
    yPosition += 10;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');

    // Montant de la caution reçue
    doc.setFont('helvetica', 'bold');
    doc.text('Montant reçu:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    const cautionFormatee = new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(occupantData.montantCaution).replace(/\u202F/g, ' ') + ' FCFA';
    doc.text(cautionFormatee, 70, yPosition);
    yPosition += 15;
  }

  // Ligne de séparation
  doc.setDrawColor(200, 200, 200);
  doc.line(20, yPosition, 190, yPosition);
  yPosition += 15;

  // Espace pour la signature
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Signature du Locataire', 20, yPosition);
  yPosition += 20;

  // Ligne pour la signature
  doc.setDrawColor(100, 100, 100);
  doc.line(20, yPosition, 100, yPosition);
  yPosition += 5;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text('Nom et signature', 20, yPosition);

  // Date de signature
  yPosition -= 5;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  doc.text('Date:', 120, yPosition - 15);
  doc.setDrawColor(100, 100, 100);
  doc.line(120, yPosition, 190, yPosition);
  yPosition += 5;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text('Date de signature', 120, yPosition);

  // Pied de page
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(
    'Document généré le ' + new Date().toLocaleDateString('fr-FR'),
    105,
    pageHeight - 10,
    { align: 'center' }
  );

  // Sauvegarder le fichier
  const fileName = `Recu_${occupantData.nom.replace(/\s+/g, '_')}.pdf`;
  doc.save(fileName);
}

// Fonction pour générer le PDF et retourner un blob (pour partage WhatsApp)
export function generateOccupantPDFBlob(occupantData: OccupantData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      // Créer un nouveau document PDF
      const doc = new jsPDF();

      // Couleurs
      const primaryColor = [0, 71, 171]; // #0047AB en RGB
      const textColor = [55, 65, 81]; // gray-700 en RGB

      // En-tête avec le nom de l'agence
      const agencyName = occupantData.agencyName || 'GESTIA';
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 40, 'F'); // Rectangle bleu en haut

      doc.setTextColor(255, 255, 255); // Texte blanc
      doc.setFontSize(28);
      doc.setFont('helvetica', 'bold');
      doc.text(agencyName, 105, 25, { align: 'center' });

      // Sous-titre
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text('Gestion Immobilière', 105, 35, { align: 'center' });

      // Réinitialiser la couleur du texte
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);

      // Position de départ pour le contenu
      let yPosition = 60;

      // Titre du document
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('Détails du Bail', 105, yPosition, { align: 'center' });
      yPosition += 15;

      // Ligne de séparation
      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPosition, 190, yPosition);
      yPosition += 15;

      // Informations du locataire
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Informations du Locataire', 20, yPosition);
      yPosition += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      
      // Nom
      doc.setFont('helvetica', 'bold');
      doc.text('Nom complet:', 20, yPosition);
      doc.setFont('helvetica', 'normal');
      doc.text(occupantData.nom, 70, yPosition);
      yPosition += 8;

      // Téléphone
      if (occupantData.telephone) {
        doc.setFont('helvetica', 'bold');
        doc.text('Téléphone:', 20, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(occupantData.telephone, 70, yPosition);
        yPosition += 8;
      }

      // Email
      if (occupantData.email) {
        doc.setFont('helvetica', 'bold');
        doc.text('Email:', 20, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(occupantData.email, 70, yPosition);
        yPosition += 8;
      }

      yPosition += 5;

      // Informations du bien
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Informations du Bien', 20, yPosition);
      yPosition += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');

      // Bien
      if (occupantData.bien) {
        doc.setFont('helvetica', 'bold');
        doc.text('Bien:', 20, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(occupantData.bien, 70, yPosition);
        yPosition += 8;
      }

      // Unité
      if (occupantData.unite) {
        doc.setFont('helvetica', 'bold');
        doc.text('Unité:', 20, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(occupantData.unite, 70, yPosition);
        yPosition += 8;
      }

      // Adresse
      if (occupantData.adresse) {
        doc.setFont('helvetica', 'bold');
        doc.text('Adresse:', 20, yPosition);
        doc.setFont('helvetica', 'normal');
        const adresseLines = doc.splitTextToSize(occupantData.adresse, 120);
        doc.text(adresseLines, 70, yPosition);
        yPosition += adresseLines.length * 5;
      }

      yPosition += 5;

      // Informations financières
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Informations Financières', 20, yPosition);
      yPosition += 10;

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');

      // Loyer mensuel
      doc.setFont('helvetica', 'bold');
      doc.text('Loyer mensuel:', 20, yPosition);
      doc.setFont('helvetica', 'normal');
      const loyerFormate = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(occupantData.loyer).replace(/\u202F/g, ' ') + ' FCFA';
      doc.text(loyerFormate, 70, yPosition);
      yPosition += 8;

      // Date d'entrée
      doc.setFont('helvetica', 'bold');
      doc.text('Date d\'entrée:', 20, yPosition);
      doc.setFont('helvetica', 'normal');
      const dateEntree = new Date(occupantData.dateEntree);
      const dateFormatee = dateEntree.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
      doc.text(dateFormatee, 70, yPosition);
      yPosition += 15;

      // Section Caution
      if (occupantData.montantCaution !== undefined && occupantData.montantCaution > 0) {
        // Ligne de séparation
        doc.setDrawColor(200, 200, 200);
        doc.line(20, yPosition, 190, yPosition);
        yPosition += 10;

        // Titre de la section Caution
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Caution', 20, yPosition);
        yPosition += 10;

        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');

        // Montant de la caution reçue
        doc.setFont('helvetica', 'bold');
        doc.text('Montant reçu:', 20, yPosition);
        doc.setFont('helvetica', 'normal');
        const cautionFormatee = new Intl.NumberFormat('fr-FR', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(occupantData.montantCaution).replace(/\u202F/g, ' ') + ' FCFA';
        doc.text(cautionFormatee, 70, yPosition);
        yPosition += 15;
      }

      // Ligne de séparation
      doc.setDrawColor(200, 200, 200);
      doc.line(20, yPosition, 190, yPosition);
      yPosition += 15;

      // Espace pour la signature
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Signature du Locataire', 20, yPosition);
      yPosition += 20;

      // Ligne pour la signature
      doc.setDrawColor(100, 100, 100);
      doc.line(20, yPosition, 100, yPosition);
      yPosition += 5;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(150, 150, 150);
      doc.text('Nom et signature', 20, yPosition);

      // Date de signature
      yPosition -= 5;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text('Date:', 120, yPosition - 15);
      doc.setDrawColor(100, 100, 100);
      doc.line(120, yPosition, 190, yPosition);
      yPosition += 5;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(150, 150, 150);
      doc.text('Date de signature', 120, yPosition);

      // Pied de page
      const pageHeight = doc.internal.pageSize.height;
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(
        'Document généré le ' + new Date().toLocaleDateString('fr-FR'),
        105,
        pageHeight - 10,
        { align: 'center' }
      );

      // Générer le blob
      const pdfBlob = doc.output('blob');
      resolve(pdfBlob);
    } catch (error) {
      reject(error);
    }
  });
}

interface PaymentReceiptData {
  occupantNom: string;
  montant: number;
  date: string;
  type: string;
  bien: string;
  modePaiement?: string;
  invoiceNumber?: string;
  reliquat?: number;
  note?: string;
  agencyName?: string; // Nom de l'agence (par défaut "GESTIA")
}

export function generatePaymentReceiptPDF(paymentData: PaymentReceiptData): void {
  const doc = new jsPDF();
  
  // Couleurs
  const primaryColor = [0, 71, 171]; // #0047AB en RGB
  const textColor = [55, 65, 81]; // gray-700 en RGB
  
  // En-tête
  const agencyName = paymentData.agencyName || 'GESTIA';
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.text(agencyName, 105, 25, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Reçu de Paiement', 105, 35, { align: 'center' });
  
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  
  let yPosition = 60;
  
  // Titre
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('REÇU DE PAIEMENT', 105, yPosition, { align: 'center' });
  yPosition += 15;
  
  // Ligne de séparation
  doc.setDrawColor(200, 200, 200);
  doc.line(20, yPosition, 190, yPosition);
  yPosition += 15;
  
  // Informations du paiement
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  
  // Numéro de facture
  if (paymentData.invoiceNumber) {
    doc.setFont('helvetica', 'bold');
    doc.text('N° Facture:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(paymentData.invoiceNumber, 70, yPosition);
    yPosition += 8;
  }
  
  // Date
  doc.setFont('helvetica', 'bold');
  doc.text('Date:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  const date = new Date(paymentData.date);
  const dateFormatee = date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  doc.text(dateFormatee, 70, yPosition);
  yPosition += 8;
  
  // Occupant
  doc.setFont('helvetica', 'bold');
  doc.text('Occupant:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(paymentData.occupantNom, 70, yPosition);
  yPosition += 8;
  
  // Bien
  doc.setFont('helvetica', 'bold');
  doc.text('Bien:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(paymentData.bien, 70, yPosition);
  yPosition += 8;
  
  // Type de paiement
  doc.setFont('helvetica', 'bold');
  doc.text('Type:', 20, yPosition);
  doc.setFont('helvetica', 'normal');
  doc.text(paymentData.type === 'LOYER' ? 'Loyer' : 'Caution', 70, yPosition);
  yPosition += 8;
  
  // Mode de paiement
  if (paymentData.modePaiement) {
    doc.setFont('helvetica', 'bold');
    doc.text('Mode de paiement:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    const mode = paymentData.modePaiement === 'ESPECES' ? 'Espèces' :
                 paymentData.modePaiement === 'VIREMENT' ? 'Virement' :
                 paymentData.modePaiement === 'MOBILE_MONEY' ? 'Mobile Money' :
                 paymentData.modePaiement === 'CHEQUE' ? 'Chèque' : paymentData.modePaiement;
    doc.text(mode, 70, yPosition);
    yPosition += 8;
  }
  
  yPosition += 5;
  
  // Montant
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Montant reçu:', 20, yPosition);
  doc.setFontSize(18);
  const montantFormate = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(paymentData.montant).replace(/\u202F/g, ' ') + ' FCFA';
  doc.text(montantFormate, 70, yPosition);
  yPosition += 15;
  
  // Reliquat si présent
  if (paymentData.reliquat !== undefined && paymentData.reliquat > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(200, 0, 0); // Rouge
    doc.text('Reliquat:', 20, yPosition);
    doc.setFont('helvetica', 'normal');
    const reliquatFormate = new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(paymentData.reliquat).replace(/\u202F/g, ' ') + ' FCFA';
    doc.text(reliquatFormate, 70, yPosition);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    yPosition += 10;
  }
  
  // Note
  if (paymentData.note) {
    yPosition += 5;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(150, 150, 150);
    doc.text(`Note: ${paymentData.note}`, 20, yPosition);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    yPosition += 10;
  }
  
  yPosition += 10;
  
  // Ligne de séparation
  doc.setDrawColor(200, 200, 200);
  doc.line(20, yPosition, 190, yPosition);
  yPosition += 15;
  
  // Signature
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Signature', 20, yPosition);
  yPosition += 20;
  
  doc.setDrawColor(100, 100, 100);
  doc.line(20, yPosition, 100, yPosition);
  yPosition += 5;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  doc.text('Nom et signature', 20, yPosition);
  
  // Pied de page
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.text(
    'Document généré le ' + new Date().toLocaleDateString('fr-FR'),
    105,
    pageHeight - 10,
    { align: 'center' }
  );
  
  // Sauvegarder
  const fileName = `Recu_Paiement_${paymentData.occupantNom.replace(/\s+/g, '_')}_${date.toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

