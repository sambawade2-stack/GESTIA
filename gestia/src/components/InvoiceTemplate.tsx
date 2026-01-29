'use client';

import { Printer, Building2, MapPin, User, Calendar } from 'lucide-react';
import { Facture } from '@/lib/mockData';
import { useState, useEffect } from 'react';

interface InvoiceTemplateProps {
  facture: Facture;
  bailleurInfo?: {
    nom: string;
    adresse: string;
    telephone?: string;
    email?: string;
  };
}

export default function InvoiceTemplate({ 
  facture,
  bailleurInfo = {
    nom: 'GESTIA',
    adresse: '123 Avenue de la Gestion, 75001 Paris',
    telephone: '+33 1 23 45 67 89',
    email: 'contact@gestia.fr'
  }
}: InvoiceTemplateProps) {
  const [bien, setBien] = useState<any>(null);

  useEffect(() => {
    // TODO: Récupérer le bien depuis l'API
    // fetch(`/api/properties/${facture.bienId}`).then(res => res.json()).then(data => setBien(data));
  }, [facture.bienId]);
  const occupant = facture.occupant;
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount).replace(/\u202F/g, ' ') + ' FCFA';
  };

  const handlePrint = () => {
    window.print();
  };

  const bienDisplay = facture.sousUniteNom 
    ? `${facture.bienNom} > ${facture.sousUniteNom}`
    : facture.bienNom;

  const uniteDisplay = facture.sousUniteNom 
    ? facture.sousUniteNom.split(' ')[0] // Extraire le type (Studio/Magasin/Chambre)
    : 'Bien complet';

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 print:py-0 print:px-0">
      {/* Bouton Imprimer - masqué lors de l'impression */}
      <div className="max-w-4xl mx-auto mb-6 print:hidden">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors shadow-sm"
        >
          <Printer className="w-5 h-5" />
          <span>Imprimer</span>
        </button>
      </div>

      {/* Facture - Format A4 */}
      <div className="max-w-[210mm] min-h-[297mm] mx-auto bg-white shadow-lg print:shadow-none print:max-w-none">
        <div className="p-12 print:p-12">
          {/* Header */}
          <div className="flex items-start justify-between mb-12 pb-8 border-b-2 border-gray-300">
            <div>
              <h1 className="text-4xl font-bold text-[#0047AB] mb-2">GESTIA</h1>
              <p className="text-sm text-gray-600">Gestion Immobilière</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600 mb-2">FACTURE</div>
              <div className="text-2xl font-bold text-gray-900 mb-1">
                N° {facture.id}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>Date d'émission : {formatDate(facture.dateEmission || facture.date || new Date().toISOString())}</span>
              </div>
            </div>
          </div>

          {/* Blocs Adresses */}
          <div className="grid grid-cols-2 gap-12 mb-12">
            {/* Bailleur */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 uppercase mb-4 tracking-wide">
                Bailleur
              </h3>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="font-semibold text-gray-900">{bailleurInfo.nom}</div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <span>{bailleurInfo.adresse}</span>
                </div>
                {bailleurInfo.telephone && (
                  <div>{bailleurInfo.telephone}</div>
                )}
                {bailleurInfo.email && (
                  <div>{bailleurInfo.email}</div>
                )}
              </div>
            </div>

            {/* Locataire */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 uppercase mb-4 tracking-wide">
                Locataire
              </h3>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="font-semibold text-gray-900">{occupant}</span>
                </div>
                {bien && (
                  <div className="flex items-start gap-2 mt-3">
                    <Building2 className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <span>{bien.adresse}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Détails du Bien */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-12">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                  Bien
                </div>
                <div className="text-lg font-semibold text-gray-900">
                  {facture.bienNom}
                </div>
              </div>
              {facture.sousUniteNom && (
                <div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Unité
                  </div>
                  <div className="text-lg font-semibold text-gray-900">
                    {facture.sousUniteNom}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tableau des montants */}
          <div className="mb-12">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className="text-left py-4 px-4 text-sm font-semibold text-gray-900 uppercase tracking-wide">
                    Description
                  </th>
                  <th className="text-center py-4 px-4 text-sm font-semibold text-gray-900 uppercase tracking-wide w-24">
                    Quantité
                  </th>
                  <th className="text-right py-4 px-4 text-sm font-semibold text-gray-900 uppercase tracking-wide w-32">
                    Prix Unitaire
                  </th>
                  <th className="text-right py-4 px-4 text-sm font-semibold text-gray-900 uppercase tracking-wide w-32">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* Loyer */}
                <tr className="border-b border-gray-200">
                  <td className="py-4 px-4 text-gray-900">
                    Loyer mensuel - {uniteDisplay}
                  </td>
                  <td className="py-4 px-4 text-center text-gray-700">1 mois</td>
                  <td className="py-4 px-4 text-right text-gray-700">
                    {formatCurrency(facture.montant)}
                  </td>
                  <td className="py-4 px-4 text-right font-semibold text-gray-900">
                    {formatCurrency(facture.montant)}
                  </td>
                </tr>
                {/* Charges */}
                {(facture.charges ?? 0) > 0 && (
                  <tr className="border-b border-gray-200">
                    <td className="py-4 px-4 text-gray-900">Charges locatives</td>
                    <td className="py-4 px-4 text-center text-gray-700">1 mois</td>
                    <td className="py-4 px-4 text-right text-gray-700">
                      {formatCurrency(facture.charges ?? 0)}
                    </td>
                    <td className="py-4 px-4 text-right font-semibold text-gray-900">
                      {formatCurrency(facture.charges ?? 0)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Total Global */}
          <div className="flex justify-end mb-12">
            <div className="w-80">
              <div className="border-2 border-gray-300 rounded-lg p-6 bg-gray-50">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Total Net à payer
                  </span>
                  <span className="text-2xl font-bold text-[#0047AB]">
                    {formatCurrency(facture.total ?? facture.montant)}
                  </span>
                </div>
                <div className="text-xs text-gray-600 pt-3 border-t border-gray-300">
                  Date d'échéance : {formatDate(facture.dateEcheance || facture.dateEmission || facture.date || new Date().toISOString())}
                </div>
              </div>
            </div>
          </div>

          {/* Note de paiement */}
          <div className="border-t border-gray-200 pt-8">
            <h3 className="text-sm font-semibold text-gray-900 uppercase mb-4 tracking-wide">
              Instructions de paiement
            </h3>
            <div className="grid grid-cols-2 gap-6 text-sm text-gray-700">
              <div>
                <div className="font-semibold text-gray-900 mb-2">Virement bancaire</div>
                <div className="space-y-1 text-xs">
                  <div>IBAN: FR76 1234 5678 9012 3456 7890 123</div>
                  <div>BIC: GESTFRPP</div>
                  <div className="mt-2">Référence: {facture.id}</div>
                </div>
              </div>
              <div>
                <div className="font-semibold text-gray-900 mb-2">Mobile Money</div>
                <div className="space-y-1 text-xs">
                  <div>Téléphone: +33 6 12 34 56 78</div>
                  <div>Code: GESTIA</div>
                  <div className="mt-2">Référence: {facture.id}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-gray-200 text-center text-xs text-gray-500">
            <p>Merci de votre confiance. GESTIA - Gestion Immobilière Professionnelle</p>
            <p className="mt-1">Cette facture a été générée automatiquement le {formatDate(new Date().toISOString())}</p>
          </div>
        </div>
      </div>

    </div>
  );
}

