'use client';

import { CheckCircle2, Download, FileText, Banknote, Calendar, Building2, User } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';

interface InstallationConfirmationCardProps {
  occupantName: string;
  contractUrl?: string;
  caution: number;
  loyer: number;
  dateEntree?: string;
  bienNom?: string;
  onDownload?: () => void;
}

export default function InstallationConfirmationCard({
  occupantName,
  contractUrl,
  caution,
  loyer,
  dateEntree,
  bienNom,
  onDownload,
}: InstallationConfirmationCardProps) {
  const handleDownload = () => {
    if (contractUrl) {
      window.open(contractUrl, '_blank');
    }
    if (onDownload) {
      onDownload();
    }
  };

  const formatCurrency = (amount: number) => {
    // Formater avec séparateurs de milliers
    return `${amount.toLocaleString('fr-FR')} FCFA`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden">
      {/* Header avec badge de confirmation */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-full">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">Installation confirmée</h3>
            <p className="text-sm text-gray-600">Locataire enregistré avec succès</p>
          </div>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="p-6 space-y-6">
        {/* Informations du locataire */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
            <div className="p-3 bg-blue-50 rounded-lg">
              <User className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Locataire</p>
              <p className="text-lg font-semibold text-gray-900">{occupantName}</p>
            </div>
          </div>

          {bienNom && (
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="p-3 bg-purple-50 rounded-lg">
                <Building2 className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Bien immobilier</p>
                <p className="text-base font-medium text-gray-900">{bienNom}</p>
              </div>
            </div>
          )}

          {dateEntree && (
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="p-3 bg-orange-50 rounded-lg">
                <Calendar className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Date d'entrée</p>
                <p className="text-base font-medium text-gray-900">{formatDate(dateEntree)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Détails financiers */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-5 border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <Banknote className="w-5 h-5 text-gray-600" />
            <h4 className="text-base font-semibold text-gray-900">Détails financiers</h4>
          </div>
          
          <div className="space-y-4">
            {/* Caution */}
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:border-yellow-300 hover:shadow-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-yellow-100 to-yellow-50 rounded-lg border border-yellow-200">
                  <FileText className="w-5 h-5 text-yellow-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Caution</p>
                  <p className="text-xs text-gray-500">Montant de garantie</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-gray-900">{formatCurrency(caution)}</p>
              </div>
            </div>

            {/* Loyer mensuel */}
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-blue-100 to-blue-50 rounded-lg border border-blue-200">
                  <XOFIcon size={18} className="text-blue-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Loyer mensuel</p>
                  <p className="text-xs text-gray-500">Paiement mensuel</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-gray-900">{formatCurrency(loyer)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bouton de téléchargement */}
        <button
          onClick={handleDownload}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-[#0047AB] text-white font-medium rounded-lg hover:bg-[#003d8f] transition-colors shadow-sm hover:shadow-md"
        >
          <Download className="w-5 h-5" />
          <span>Télécharger le contrat</span>
        </button>

        {/* Note informative */}
        <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <FileText className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-800">
            Le contrat de bail a été généré avec succès. Vous pouvez le télécharger en cliquant sur le bouton ci-dessus.
          </p>
        </div>
      </div>
    </div>
  );
}
