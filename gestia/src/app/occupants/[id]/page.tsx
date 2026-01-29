'use client';

import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import EditOccupantForm from '@/components/EditOccupantForm';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, FileText, Edit, Trash2, Building2, Download } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { generateOccupantPDF } from '@/lib/pdfUtils';

interface Payment {
  id: string;
  montant: number;
  date: string;
  type: string;
  reliquat: number;
  modePaiement: string;
}

interface Occupant {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  cni?: string;
  bien: string;
  bienId: string;
  dateEntree: string;
  dateFin?: string;
  loyer: number;
  statut: 'actif' | 'en_retard' | 'préavis' | 'vacant';
  adresse: string;
  typeBien: 'maison' | 'magasin' | 'cantine' | 'appartement';
  montantCaution?: number;
  payments?: Payment[];
}

export default function OccupantDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const occupantId = params.id as string;
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [occupant, setOccupant] = useState<Occupant | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOccupant() {
      if (!occupantId) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/occupants/${occupantId}`);
        if (response.ok) {
          const data = await response.json();
          setOccupant(data);
        } else if (response.status === 404) {
          setOccupant(null);
        }
      } catch (error) {
        console.error('Erreur lors de la récupération de l\'occupant:', error);
        setOccupant(null);
      } finally {
        setLoading(false);
      }
    }

    fetchOccupant();
  }, [occupantId]);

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

  if (!occupant) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 lg:p-12">
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Occupant non trouvé</h2>
            <p className="text-gray-600 mb-6">L'occupant que vous recherchez n'existe pas.</p>
            <Link
              href="/occupants"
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

  const handleDelete = () => {
    // Ici, vous ajouteriez la logique pour supprimer l'occupant
    console.log('Suppression de l\'occupant:', occupantId);
    
    // Simuler un délai de suppression
    setTimeout(() => {
      // Rediriger vers la liste des occupants
      router.push('/occupants');
    }, 500);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Link
              href="/occupants"
              className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </Link>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{occupant.nom}</h1>
              <p className="text-gray-600">Détails de l'occupant</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (occupant) {
                    const url = `http://www.gestia.com/api/pdf/${occupant.id}`;
                    window.open(url, '_blank'); // Ouvre le PDF dans un nouvel onglet pour que l'utilisateur l'enregistre
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Télécharger le contrat</span>
              </button>
              <button
                onClick={async () => {
                  if (occupant) {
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
                    
                    generateOccupantPDF({
                      nom: occupant.nom,
                      loyer: occupant.loyer,
                      unite: occupant.typeBien,
                      dateEntree: occupant.dateEntree,
                      bien: occupant.bien,
                      adresse: occupant.adresse,
                      telephone: occupant.telephone,
                      email: occupant.email,
                      montantCaution: occupant.montantCaution,
                      agencyName,
                    });
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Télécharger PDF</span>
              </button>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span>Modifier</span>
              </button>
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-red-700 font-medium hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Supprimer</span>
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-[#0047AB]/10">
                  <XOFIcon size={24} className="text-[#0047AB]" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Loyer mensuel</p>
              <p className="text-3xl font-bold text-gray-900">
                {occupant.loyer.toLocaleString('fr-FR')} FCFA
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-green-100">
                  <Building2 className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Bien occupé</p>
              <p className="text-xl font-bold text-gray-900">{occupant.bien}</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${occupant.statut === 'actif' ? 'bg-green-100' : 'bg-red-100'}`}>
                  <FileText className={`w-6 h-6 ${occupant.statut === 'actif' ? 'text-green-600' : 'text-red-600'}`} />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Statut</p>
              <p className="text-3xl font-bold text-gray-900">
                {occupant.statut === 'actif' ? 'Actif' : 'En retard'}
              </p>
            </div>
          </div>

          {/* Informations principales */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Informations personnelles</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Nom complet</label>
                  <p className="text-base text-gray-900 font-medium">{occupant.nom}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Statut</label>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                      occupant.statut === 'actif'
                        ? 'bg-green-100 text-green-800 border border-green-200'
                        : 'bg-red-100 text-red-800 border border-red-200'
                    }`}
                  >
                    {occupant.statut === 'actif' ? 'Actif' : 'En retard'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Email</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <Mail className="w-5 h-5 text-gray-400" />
                    <span>{occupant.email || 'N/A'}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Téléphone</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <span>{occupant.telephone}</span>
                  </div>
                </div>
                {occupant.cni && (
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-2">Numéro CNI</label>
                    <div className="flex items-center gap-2 text-base text-gray-900">
                      <FileText className="w-5 h-5 text-gray-400" />
                      <span>{occupant.cni}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Informations du bien */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Informations du bien</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Bien occupé</label>
                  <Link
                    href={`/biens/${occupant.bienId}`}
                    className="flex items-center gap-2 text-base text-[#0047AB] font-medium hover:underline"
                  >
                    <Building2 className="w-5 h-5" />
                    <span>{occupant.bien}</span>
                  </Link>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Adresse</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <span>{occupant.adresse}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Date d'entrée</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span>{formatDate(occupant.dateEntree)}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Loyer mensuel</label>
                  <p className="text-base text-gray-900 font-semibold">
                    {occupant.loyer.toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Historique des paiements */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Historique des paiements</h2>
            </div>
            <div className="p-6">
              {occupant.payments && occupant.payments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Type
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Montant
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Reliquat
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Mode de paiement
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {occupant.payments.map((payment) => (
                        <tr key={payment.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(payment.date)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                            {payment.type}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-gray-900">
                            {payment.montant.toLocaleString('fr-FR')} FCFA
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                            {payment.reliquat > 0 ? (
                              <span className="text-red-600 font-medium">
                                {payment.reliquat.toLocaleString('fr-FR')} FCFA
                              </span>
                            ) : (
                              <span className="text-green-600">Soldé</span>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                            {payment.modePaiement}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-sm">Aucun paiement enregistré pour cet occupant</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modale de modification */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Modifier l'occupant"
        size="lg"
      >
        {occupant && (
          <EditOccupantForm
            occupant={occupant}
            onClose={() => setIsEditModalOpen(false)}
            onSuccess={() => {
              console.log('Occupant modifié avec succès');
              // Ici, vous pourriez rafraîchir les données
            }}
          />
        )}
      </Modal>

      {/* Modale de confirmation de suppression */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirmer la suppression"
        size="md"
      >
        {occupant && (
          <DeleteConfirmModal
            title="Supprimer l'occupant"
            message="Êtes-vous sûr de vouloir supprimer cet occupant ?"
            itemName={occupant.nom}
            onConfirm={handleDelete}
            onCancel={() => setIsDeleteModalOpen(false)}
          />
        )}
      </Modal>
    </div>
  );
}

