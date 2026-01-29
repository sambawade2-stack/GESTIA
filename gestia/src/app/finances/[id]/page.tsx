'use client';

import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import { ArrowLeft, Calendar, Building2, FileText, Download, Edit, Trash2, Loader2, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { Transaction } from '@/lib/mockData';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect, useTransition } from 'react';
import { updatePaymentStatus, deletePayment } from '@/lib/actions';
import { generatePaymentReceiptPDF } from '@/lib/pdfUtils';

interface TransactionDetails extends Transaction {
  type?: string;
  modePaiement?: string;
  reliquat?: number;
  note?: string | null;
  invoiceNumber?: string | null;
  agencyFees?: number;
  netToOwner?: number;
  occupantNom?: string;
  occupantTelephone?: string | null;
}

export default function TransactionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const transactionId = params.id as string;
  const [transaction, setTransaction] = useState<TransactionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    async function fetchTransaction() {
      if (!transactionId) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/payments/${transactionId}`);
        if (response.ok) {
          const data = await response.json();
          setTransaction(data);
        } else if (response.status === 404) {
          setTransaction(null);
        } else {
          console.error('Erreur lors de la récupération de la transaction');
        }
      } catch (error) {
        console.error('Erreur:', error);
        setTransaction(null);
      } finally {
        setLoading(false);
      }
    }

    fetchTransaction();
  }, [transactionId]);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 lg:p-12 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-[#0047AB] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Chargement...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 lg:p-12">
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Transaction non trouvée</h2>
            <p className="text-gray-600 mb-6">La transaction que vous recherchez n'existe pas.</p>
            <Link
              href="/finances"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour à la liste</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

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

  const getStatusBadge = (statut: typeof transaction.statut) => {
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
        className={`px-4 py-2 rounded-full text-sm font-medium border ${styles[statut]}`}
      >
        {labels[statut]}
      </span>
    );
  };

  const handleMarkAsPaid = async () => {
    if (!transaction) return;

    startTransition(async () => {
      try {
        await updatePaymentStatus(transactionId, 'PAID');
        // Recharger les données
        const response = await fetch(`/api/payments/${transactionId}`);
        if (response.ok) {
          const data = await response.json();
          setTransaction(data);
        }
        // Rafraîchir toutes les pages pour synchroniser les données
        router.refresh();
      } catch (error) {
        console.error('Erreur lors de la mise à jour du statut:', error);
        alert('Erreur lors de la mise à jour du statut');
      }
    });
  };

  const handleDownloadReceipt = async () => {
    if (!transaction) return;

    // Récupérer le nom de l'agence depuis l'API
    let agencyName = 'GESTIA';
    try {
      const response = await fetch('/api/agency-config');
      if (response.ok) {
        const data = await response.json();
        agencyName = data.agencyName || 'GESTIA';
      }
    } catch (error) {
      console.error('Erreur lors de la récupération du nom de l\'agence:', error);
    }

    generatePaymentReceiptPDF({
      occupantNom: transaction.occupantNom || 'N/A',
      montant: transaction.montant,
      date: transaction.date,
      type: transaction.type || 'LOYER',
      bien: transaction.bien,
      modePaiement: transaction.modePaiement,
      invoiceNumber: transaction.invoiceNumber || undefined,
      reliquat: transaction.reliquat,
      note: transaction.note || undefined,
      agencyName,
    });
  };

  const handleSendReminder = () => {
    if (!transaction || !transaction.occupantNom) {
      alert('Impossible d\'envoyer un rappel : informations manquantes');
      return;
    }

    const moisActuel = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const message = `Bonjour ${transaction.occupantNom}, sauf erreur de notre part, le paiement de ${transaction.montant.toLocaleString('fr-FR')} FCFA pour ${transaction.bien} n'a pas encore été confirmé. Merci de régulariser au plus vite. L'équipe GESTIA.`;
    
    const encodedMessage = encodeURIComponent(message);
    
    // Si on a le numéro de téléphone, l'utiliser, sinon ouvrir WhatsApp sans numéro
    if (transaction.occupantTelephone) {
      const phoneNumber = transaction.occupantTelephone.replace(/\D/g, '');
      window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
    }
  };

  const handleDelete = async () => {
    if (!transaction) return;

    setIsDeleting(true);
    try {
      await deletePayment(transactionId);
      router.push('/finances');
      router.refresh();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      alert('Erreur lors de la suppression du paiement');
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Link
              href="/finances"
              className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </Link>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Détails de la transaction</h1>
              <p className="text-gray-600">Informations complètes sur cette transaction</p>
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors">
                <Download className="w-4 h-4" />
                <span>Exporter</span>
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors">
                <Edit className="w-4 h-4" />
                <span>Modifier</span>
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-[#0047AB]/10 flex items-center justify-center">
                  <XOFIcon size={20} className="text-[#0047AB]" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Montant</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(transaction.montant)}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-blue-100">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Date</p>
              <p className="text-xl font-bold text-gray-900">
                {formatDate(transaction.date)}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${
                  transaction.statut === 'payé' ? 'bg-green-100' :
                  transaction.statut === 'en_attente' ? 'bg-yellow-100' :
                  'bg-red-100'
                }`}>
                  <FileText className={`w-6 h-6 ${
                    transaction.statut === 'payé' ? 'text-green-600' :
                    transaction.statut === 'en_attente' ? 'text-yellow-600' :
                    'text-red-600'
                  }`} />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Statut</p>
              <div className="mt-2">
                {getStatusBadge(transaction.statut)}
              </div>
            </div>
          </div>

          {/* Informations principales */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Informations de la transaction</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Description</label>
                  <p className="text-base text-gray-900 font-medium">{transaction.description}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Bien concerné</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <Building2 className="w-5 h-5 text-gray-400" />
                    <span>{transaction.bien}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Date de la transaction</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span>{formatDate(transaction.date)}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Montant</label>
                  <p className="text-base text-gray-900 font-semibold text-xl">
                    {formatCurrency(transaction.montant)}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Statut</label>
                  {getStatusBadge(transaction.statut)}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">ID Transaction</label>
                  <p className="text-base text-gray-900 font-mono">{transaction.id}</p>
                </div>
                {transaction.type && (
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">Type de paiement</label>
                    <p className="text-base text-gray-900 font-medium">
                      {transaction.type === 'LOYER' ? 'Loyer' : 'Caution'}
                    </p>
                  </div>
                )}
                {transaction.modePaiement && (
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">Mode de paiement</label>
                    <p className="text-base text-gray-900 font-medium">
                      {transaction.modePaiement === 'ESPECES' ? 'Espèces' :
                       transaction.modePaiement === 'VIREMENT' ? 'Virement' :
                       transaction.modePaiement === 'MOBILE_MONEY' ? 'Mobile Money' :
                       transaction.modePaiement === 'CHEQUE' ? 'Chèque' : transaction.modePaiement}
                    </p>
                  </div>
                )}
                {transaction.reliquat !== undefined && transaction.reliquat > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">Reliquat</label>
                    <p className="text-base text-orange-600 font-semibold">
                      {formatCurrency(transaction.reliquat)}
                    </p>
                  </div>
                )}
                {transaction.invoiceNumber && (
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">Numéro de facture</label>
                    <p className="text-base text-gray-900 font-mono">{transaction.invoiceNumber}</p>
                  </div>
                )}
                {transaction.occupantNom && (
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">Occupant</label>
                    <p className="text-base text-gray-900 font-medium">{transaction.occupantNom}</p>
                  </div>
                )}
              </div>
              {transaction.note && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <label className="block text-sm font-medium text-gray-600 mb-2">Note / Référence</label>
                  <p className="text-base text-gray-900">{transaction.note}</p>
                </div>
              )}
              {(transaction.agencyFees !== undefined || transaction.netToOwner !== undefined) && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Répartition financière</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {transaction.agencyFees !== undefined && (
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Frais d'agence</label>
                        <p className="text-base text-gray-900 font-semibold">
                          {formatCurrency(transaction.agencyFees)}
                        </p>
                      </div>
                    )}
                    {transaction.netToOwner !== undefined && (
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Net au propriétaire</label>
                        <p className="text-base text-gray-900 font-semibold">
                          {formatCurrency(transaction.netToOwner)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Actions</h2>
            </div>
            <div className="p-6">
              <div className="flex flex-wrap gap-4">
                {transaction.statut !== 'payé' && (
                  <button
                    onClick={handleMarkAsPaid}
                    disabled={isPending}
                    className="px-6 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Mise à jour...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Marquer comme payé</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={handleDownloadReceipt}
                  className="px-6 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Télécharger le reçu</span>
                </button>
                {transaction.statut !== 'payé' && (
                  <button
                    onClick={handleSendReminder}
                    className="px-6 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Envoyer un rappel</span>
                  </button>
                )}
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="px-6 py-2 rounded-lg border border-red-200 text-red-700 font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Supprimer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Modale de confirmation de suppression */}
      {isDeleteModalOpen && (
        <Modal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          title="Confirmer la suppression"
          size="md"
        >
          <DeleteConfirmModal
            title="Supprimer le paiement"
            message="Êtes-vous sûr de vouloir supprimer ce paiement ?"
            itemName={`Paiement de ${transaction?.montant.toLocaleString('fr-FR')} FCFA`}
            onConfirm={handleDelete}
            onCancel={() => setIsDeleteModalOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}

