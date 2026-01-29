'use client';

import { MoveInBalanceResult } from '@/lib/calculations';
import { Banknote, Calendar, Calculator, Receipt } from 'lucide-react';
import XOFIcon from './XOFIcon';

interface MoveInSummaryProps {
  balance: MoveInBalanceResult;
  className?: string;
}

/**
 * Composant pour afficher le résumé des montants à payer lors de l'installation
 */
export default function MoveInSummary({ balance, className = '' }: MoveInSummaryProps) {
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount) + ' FCFA';
  };

  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-sm ${className}`}>
      <div className="p-6">
        {/* En-tête */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Calculator className="w-5 h-5 text-[#0047AB]" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Résumé des montants</h3>
            <p className="text-sm text-gray-600">Détail du total à payer</p>
          </div>
        </div>

        {/* Détails des montants */}
        <div className="space-y-4 mb-6">
          {/* Loyer */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-gray-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Loyer mensuel</p>
                {balance.isProrated && (
                  <p className="text-xs text-gray-500">
                    Prorata : {balance.daysRemaining} jour{balance.daysRemaining > 1 ? 's' : ''} sur {balance.daysInMonth}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900">
                {formatCurrency(balance.proratedRent)}
              </p>
              {balance.isProrated && balance.proratedRent !== balance.monthlyRent && (
                <p className="text-xs text-gray-500 line-through">
                  {formatCurrency(balance.monthlyRent)}
                </p>
              )}
            </div>
          </div>

          {/* Caution */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <Banknote className="w-5 h-5 text-gray-600" />
              <div>
                <p className="text-sm font-medium text-gray-900">Caution</p>
                <p className="text-xs text-gray-500">
                  {balance.securityDeposit === balance.monthlyRent
                    ? '1 mois de loyer'
                    : balance.securityDeposit === balance.monthlyRent * 2
                    ? '2 mois de loyer'
                    : 'Montant fixe'}
                </p>
              </div>
            </div>
            <p className="text-sm font-semibold text-gray-900">
              {formatCurrency(balance.securityDeposit)}
            </p>
          </div>

          {/* Frais d'agence */}
          {balance.agencyFees > 0 && (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Receipt className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Frais d'agence</p>
                  <p className="text-xs text-gray-500">Honoraires de gestion</p>
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-900">
                {formatCurrency(balance.agencyFees)}
              </p>
            </div>
          )}
        </div>

        {/* Séparateur */}
        <div className="border-t border-gray-200 my-4"></div>

        {/* Total */}
        <div className="flex items-center justify-between p-4 bg-[#0047AB]/10 rounded-lg border-2 border-[#0047AB]/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#0047AB] rounded-lg">
              <XOFIcon size={20} className="text-white" />
            </div>
            <div>
              <p className="text-base font-semibold text-gray-900">Total à payer</p>
              <p className="text-xs text-gray-600">Montant total à verser</p>
            </div>
          </div>
          <p className="text-2xl font-bold text-[#0047AB]">
            {formatCurrency(balance.total)}
          </p>
        </div>

        {/* Note informative si prorata */}
        {balance.isProrated && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800">
              <span className="font-semibold">Note :</span> Le loyer est calculé au prorata car l'entrée se fait en milieu de mois.
              Le loyer complet sera dû le mois suivant.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
