'use client';

import { Transaction } from '@/lib/mockData';
import Link from 'next/link';
import { memo, useMemo } from 'react';

interface TransactionTableProps {
  transactions: Transaction[];
}

function TransactionTable({ transactions }: TransactionTableProps) {
  const getStatusBadge = (statut: Transaction['statut']) => {
    const styles = {
      payé: 'bg-green-100 text-green-800 border-green-200',
      en_attente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      retard: 'bg-red-100 text-red-800 border-red-200',
    };

    const labels = {
      payé: 'Payé',
      en_attente: 'En attente',
      retard: 'En retard',
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-medium border ${styles[statut]}`}
      >
        {labels[statut]}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric' 
      });
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount).replace(/\u202F/g, ' ') + ' FCFA';
  };

  // Mémoriser les transactions formatées pour éviter les recalculs
  const formattedTransactions = useMemo(() => {
    return transactions.map((transaction) => ({
      ...transaction,
      formattedDate: formatDate(transaction.date),
      formattedAmount: formatCurrency(transaction.montant),
    }));
  }, [transactions]);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900">Dernières transactions</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Bien
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Montant
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  Aucune transaction enregistrée
                </td>
              </tr>
            ) : (
              formattedTransactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {transaction.formattedDate}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    {transaction.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {transaction.bien}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                    {transaction.formattedAmount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(transaction.statut)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      href={`/finances/${transaction.id}`}
                      className="text-[#0047AB] hover:text-[#003d8f] text-sm font-medium"
                    >
                      Voir détails
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default memo(TransactionTable);
