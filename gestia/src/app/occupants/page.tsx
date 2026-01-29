'use client';

import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import AddOccupantForm from '@/components/AddOccupantForm';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import { Users, UserPlus, Mail, Phone, Calendar, FileText, Building2, Edit, Trash2, MoreVertical, Search, Download } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { generateOccupantPDF } from '@/lib/pdfUtils';
import { updateTenantStatus, deleteTenant } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface Occupant {
  id: string;
  nom: string;
  email?: string;
  telephone: string;
  cni?: string;
  bien: string;
  bienId: string;
  bienNom?: string;
  sousUniteId?: string;
  sousUniteNom?: string;
  dateEntree: string;
  loyer: number;
  statut: 'actif' | 'en_retard' | 'préavis' | 'vacant' | 'inactif';
  montantCaution?: number;
}

export default function OccupantsPage() {
  const [isAddOccupantModalOpen, setIsAddOccupantModalOpen] = useState(false);
  const [occupants, setOccupants] = useState<Occupant[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedOccupant, setSelectedOccupant] = useState<Occupant | null>(null);
  const [statusChangeModalOpen, setStatusChangeModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'tous' | 'actif' | 'en_retard' | 'préavis' | 'inactif'>('tous');
  const [refresh, setRefresh] = useState(false);
  const router = useRouter();

  // Fonction pour charger les occupants
  const loadTenants = useCallback(async () => {
    try {
      setLoading(true);
      // Utiliser un timestamp pour forcer le rafraîchissement et éviter le cache
      const response = await fetch(`/api/occupants/stats?t=${Date.now()}`, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
        },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.error) {
          console.error('Erreur API:', data.error);
          alert(`Erreur: ${data.error}`);
        } else {
          setOccupants(data.occupants || []);
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Erreur inconnue' }));
        console.error('Erreur HTTP:', response.status, errorData);
        alert(`Erreur ${response.status}: ${errorData.error || 'Erreur lors de la récupération des données'}`);
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement des occupants:', error);
      alert(`Erreur de connexion: ${error.message || 'Impossible de se connecter au serveur'}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // Charger les occupants au montage et quand refresh change
  useEffect(() => {
    loadTenants();
  }, [refresh, loadTenants]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const handleDeleteClick = (occupant: Occupant) => {
    setSelectedOccupant(occupant);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedOccupant) return;

    setIsUpdating(true);
    const formData = new FormData();
    formData.append('tenantId', selectedOccupant.id);

    const result = await deleteTenant(formData);

    if (result.success) {
      setDeleteModalOpen(false);
      setSelectedOccupant(null);
      setRefresh(prev => !prev);
    } else {
      alert(result.error || 'Erreur lors de la suppression');
    }
    setIsUpdating(false);
  };

  const handleStatusChange = async (occupant: Occupant, newStatus: 'actif' | 'en_retard' | 'préavis' | 'inactif') => {
    setIsUpdating(true);
    const formData = new FormData();
    formData.append('tenantId', occupant.id);
    formData.append('status', newStatus);

    const result = await updateTenantStatus(formData);

    if (result.success) {
      setStatusChangeModalOpen(false);
      setSelectedOccupant(null);
      setRefresh(prev => !prev);
    } else {
      alert(result.error || 'Erreur lors de la mise à jour du statut');
    }
    setIsUpdating(false);
  };

  const openStatusChangeModal = (occupant: Occupant) => {
    setSelectedOccupant(occupant);
    setStatusChangeModalOpen(true);
  };

  // Filtrer les occupants en fonction de la recherche et du statut
  const filteredOccupants = occupants.filter((occupant) => {
    // Filtre par statut
    if (statusFilter !== 'tous' && occupant.statut !== statusFilter) {
      return false;
    }
    
    // Filtre par recherche textuelle
    if (!searchQuery.trim()) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      occupant.nom.toLowerCase().includes(query) ||
      occupant.telephone.toLowerCase().includes(query) ||
      (occupant.email && occupant.email.toLowerCase().includes(query)) ||
      (occupant.cni && occupant.cni.toLowerCase().includes(query)) ||
      (occupant.bienNom && occupant.bienNom.toLowerCase().includes(query)) ||
      (occupant.bien && occupant.bien.toLowerCase().includes(query)) ||
      (occupant.sousUniteNom && occupant.sousUniteNom.toLowerCase().includes(query))
    );
  });

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Occupants</h1>
              <p className="text-gray-600">Gérez tous vos locataires et occupants</p>
            </div>
            <button
              onClick={() => setIsAddOccupantModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors"
            >
              <UserPlus className="w-5 h-5" />
              <span>Ajouter un occupant</span>
            </button>
          </div>

          {/* Barres de filtrage */}
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Barre de recherche */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher par nom, téléphone, email, CNI, bien..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
              />
            </div>
            
            {/* Filtre par statut */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Statut:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm font-medium text-gray-700 cursor-pointer min-w-[140px]"
              >
                <option value="tous">Tous</option>
                <option value="actif">Actif</option>
                <option value="en_retard">En retard</option>
                <option value="préavis">Préavis</option>
                <option value="inactif">Inactif</option>
              </select>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total occupants</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {loading ? (
                      <span className="text-gray-400">...</span>
                    ) : (
                      filteredOccupants.length
                    )}
                  </p>
                </div>
                <Users className="w-8 h-8 text-[#0047AB]" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Occupants actifs</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {loading ? (
                      <span className="text-gray-400">...</span>
                    ) : (
                      filteredOccupants.filter((o) => o.statut === 'actif').length
                    )}
                  </p>
                </div>
                <Users className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">En retard</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {loading ? (
                      <span className="text-gray-400">...</span>
                    ) : (
                      filteredOccupants.filter((o) => o.statut === 'en_retard').length
                    )}
                  </p>
                </div>
                <Users className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </div>

          {/* Liste des occupants */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Liste des occupants</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {filteredOccupants.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-gray-600 mb-4">
                    {searchQuery.trim() 
                      ? `Aucun occupant trouvé pour "${searchQuery}"`
                      : 'Aucun occupant enregistré'}
                  </p>
                  {!searchQuery.trim() && statusFilter === 'tous' && occupants.length === 0 && !loading && (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg max-w-md mx-auto">
                      <p className="text-sm text-blue-800">
                        💡 La base de données semble vide. Exécutez{' '}
                        <code className="bg-blue-100 px-2 py-1 rounded">npx prisma db seed</code>{' '}
                        pour remplir la base de données avec des données de test.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                filteredOccupants.map((occupant) => (
                <div
                  key={occupant.id}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="text-lg font-semibold text-gray-900">{occupant.nom}</h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium border ${
                            occupant.statut === 'actif'
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : occupant.statut === 'en_retard'
                              ? 'bg-red-100 text-red-800 border-red-200'
                              : occupant.statut === 'préavis'
                              ? 'bg-yellow-100 text-yellow-800 border-yellow-200'
                              : 'bg-gray-100 text-gray-800 border-gray-200'
                          }`}
                        >
                          {occupant.statut === 'actif'
                            ? 'Actif'
                            : occupant.statut === 'en_retard'
                            ? 'En retard'
                            : occupant.statut === 'préavis'
                            ? 'Préavis'
                            : 'Inactif'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Building2 className="w-4 h-4" />
                          <span>{occupant.bienNom || occupant.bien}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail className="w-4 h-4" />
                          <span>{occupant.email || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone className="w-4 h-4" />
                          <span>{occupant.telephone}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>Entrée: {formatDate(occupant.dateEntree)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <div className="text-left sm:text-right">
                        <p className="text-sm text-gray-600">Loyer mensuel</p>
                        <p className="text-xl font-bold text-gray-900">
                          {occupant.loyer.toLocaleString('fr-FR')} FCFA
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            const url = `http://www.gestia.com/api/pdf/${occupant.id}`;
                            window.open(url, '_blank'); // Ouvre le PDF dans un nouvel onglet pour que l'utilisateur l'enregistre
                          }}
                          className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
                          title="Télécharger le contrat"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={async () => {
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
                              unite: occupant.sousUniteNom || occupant.bien,
                              dateEntree: occupant.dateEntree,
                              bien: occupant.bienNom || occupant.bien,
                              telephone: occupant.telephone,
                              email: occupant.email,
                              montantCaution: occupant.montantCaution,
                              agencyName,
                            });
                          }}
                          className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                          title="Télécharger le PDF du bail"
                        >
                          <FileText className="w-4 h-4 text-gray-400 hover:text-blue-600 transition-colors" />
                        </button>
                        <button
                          onClick={() => openStatusChangeModal(occupant)}
                          className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                          title="Modifier le statut"
                          disabled={isUpdating}
                        >
                          <Edit className="w-4 h-4 text-gray-400 hover:text-[#0047AB] transition-colors" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(occupant)}
                          className="px-4 py-2 rounded-lg border border-red-200 text-red-700 font-medium hover:bg-red-50 transition-colors"
                          title="Supprimer l'occupant"
                          disabled={isUpdating}
                        >
                          <Trash2 className="w-4 h-4 text-red-400 hover:text-red-600 transition-colors" />
                        </button>
                        <Link
                          href={`/occupants/${occupant.id}`}
                          className="px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors inline-block text-center"
                        >
                          Voir détails
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modale d'ajout d'occupant */}
      <Modal
        isOpen={isAddOccupantModalOpen}
        onClose={() => setIsAddOccupantModalOpen(false)}
        title="Ajouter un occupant"
        size="lg"
      >
        <AddOccupantForm
          onClose={() => setIsAddOccupantModalOpen(false)}
          onSuccess={() => {
            // Rafraîchir immédiatement les données après l'ajout d'un occupant
            setRefresh(prev => !prev);
            // Ne pas fermer la modale ici, elle se fermera automatiquement après 3 secondes
          }}
        />
      </Modal>

      {/* Modale de confirmation de suppression */}
      {selectedOccupant && (
        <Modal
          isOpen={deleteModalOpen}
          onClose={() => {
            setDeleteModalOpen(false);
            setSelectedOccupant(null);
          }}
          title="Supprimer l'occupant"
          size="md"
        >
          <DeleteConfirmModal
            title="Supprimer l'occupant"
            message={`Êtes-vous sûr de vouloir supprimer l'occupant "${selectedOccupant.nom}" ? Cette action est irréversible et supprimera également tous les paiements associés.`}
            itemName={selectedOccupant.nom}
            onConfirm={handleDeleteConfirm}
            onCancel={() => {
              setDeleteModalOpen(false);
              setSelectedOccupant(null);
            }}
          />
        </Modal>
      )}

      {/* Modale de changement de statut */}
      <Modal
        isOpen={statusChangeModalOpen}
        onClose={() => {
          setStatusChangeModalOpen(false);
          setSelectedOccupant(null);
        }}
        title="Modifier le statut"
        size="md"
      >
        {selectedOccupant && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Sélectionnez le nouveau statut pour <strong>{selectedOccupant.nom}</strong>
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(['actif', 'en_retard', 'préavis', 'inactif'] as const).map((status) => {
                const statusLabels = {
                  actif: 'Actif',
                  en_retard: 'En retard',
                  préavis: 'Préavis',
                  inactif: 'Inactif',
                };
                const statusColors = {
                  actif: 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100',
                  en_retard: 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100',
                  préavis: 'bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100',
                  inactif: 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100',
                };
                const isSelected = selectedOccupant.statut === status;

                return (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(selectedOccupant, status)}
                    disabled={isUpdating || isSelected}
                    className={`px-4 py-3 rounded-lg border-2 font-medium transition-all ${
                      isSelected
                        ? statusColors[status] + ' ring-2 ring-offset-2 ring-[#0047AB]'
                        : statusColors[status]
                    } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    {statusLabels[status]}
                    {isSelected && ' ✓'}
                  </button>
                );
              })}
            </div>
            {isUpdating && (
              <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                <div className="w-4 h-4 border-2 border-[#0047AB] border-t-transparent rounded-full animate-spin" />
                <span>Mise à jour en cours...</span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

