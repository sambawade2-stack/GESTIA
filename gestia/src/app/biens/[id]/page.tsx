'use client';

import Sidebar from '@/components/Sidebar';
import SlideOver from '@/components/SlideOver';
import EditPropertyForm from '@/components/EditPropertyForm';
import { ArrowLeft, MapPin, Calendar, Users, FileText, Edit, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { deleteProperty } from '@/lib/actions';

interface Property {
  id: string;
  nom: string; // Transformé depuis 'name' par l'API
  adresse: string; // Transformé depuis 'address' par l'API
  ownerName?: string;
  ownerPhone?: string;
  units: Array<{
    id: string;
    type: string;
    prix: number;
    tenant: {
      id: string;
      nom: string;
      statut: string;
    } | null;
  }>;
}

export default function BienDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const bienId = params?.id as string;
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!bienId) {
      setLoading(false);
      return;
    }

    async function fetchProperty() {
      try {
        const response = await fetch(`/api/properties/${bienId}`);
        if (!response.ok) {
          if (response.status === 404) {
            setProperty(null);
            setLoading(false);
            return;
          }
          throw new Error('Erreur lors de la récupération de la propriété');
        }
        const data = await response.json();
        setProperty(data);
      } catch (error) {
        console.error('Erreur:', error);
        setProperty(null);
      } finally {
        setLoading(false);
      }
    }
    fetchProperty();
  }, [bienId]);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0047AB]" />
        </main>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 lg:p-12">
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Bien non trouvé</h2>
            <p className="text-gray-600 mb-6">Le bien que vous recherchez n'existe pas.</p>
            <Link
              href="/biens"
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

  // Transformer les données Prisma en format compatible
  const bien = {
    id: property.id,
    nom: property.nom,
    // Déterminer le type de bien en fonction du type de la première unité
    type: property.units.length > 0
      ? property.units[0]?.type === 'MAISON'
        ? 'maison'
        : property.units[0]?.type === 'IMMEUBLE'
          ? 'immeuble'
          : property.units[0]?.type === 'MAGASIN'
            ? 'magasin'
            : property.units[0]?.type === 'CANTINE'
              ? 'cantine'
              : 'magasin'
      : 'magasin',
    adresse: property.adresse,
    loyer: property.units.reduce((sum, u) => sum + u.prix, 0),
    statut: property.units.some((u) => u.tenant !== null) ? 'occupé' : 'libre',
  };

  if (!bien) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-8 lg:p-12">
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Bien non trouvé</h2>
            <p className="text-gray-600 mb-6">Le bien que vous recherchez n'existe pas.</p>
            <Link
              href="/biens"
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

  const getTypeLabel = (type: typeof bien.type) => {
    const labels: Record<string, string> = {
      maison: 'Maison',
      magasin: 'Magasin',
      cantine: 'Cantine',
      appartement: 'Appartement',
      immeuble: 'Immeuble',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type: typeof bien.type) => {
    const colors: Record<string, string> = {
      maison: 'bg-blue-100 text-blue-800 border-blue-200',
      magasin: 'bg-purple-100 text-purple-800 border-purple-200',
      cantine: 'bg-orange-100 text-orange-800 border-orange-200',
      appartement: 'bg-green-100 text-green-800 border-green-200',
      immeuble: 'bg-purple-100 text-purple-800 border-purple-200',
    };
    return colors[type] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Link
              href="/biens"
              className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </Link>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{bien.nom}</h1>
              <p className="text-gray-600">Détails du bien immobilier</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span>Modifier</span>
              </button>
              <button
                onClick={() => setIsDeleteConfirmOpen(true)}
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
                <div className="p-3 rounded-lg bg-[#0047AB]/10 flex items-center justify-center">
                  <XOFIcon size={20} className="text-[#0047AB]" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Loyer mensuel</p>
              <p className="text-3xl font-bold text-gray-900">
                {bien.loyer.toLocaleString('fr-FR')} FCFA
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-green-100">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Statut</p>
              <p className="text-3xl font-bold text-gray-900">
                {bien.statut === 'occupé' ? 'Occupé' : 'Libre'}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-purple-100">
                  <FileText className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Type</p>
              <p className="text-3xl font-bold text-gray-900">{getTypeLabel(bien.type)}</p>
            </div>
          </div>

          {/* Informations principales */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Informations principales</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Nom du bien</label>
                  <p className="text-base text-gray-900 font-medium">{bien.nom}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Type</label>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium border ${getTypeColor(bien.type)}`}>
                    {getTypeLabel(bien.type)}
                  </span>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-600 mb-2">Adresse</label>
                  <div className="flex items-center gap-2 text-base text-gray-900">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <span>{bien.adresse}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Loyer mensuel</label>
                  <p className="text-base text-gray-900 font-semibold">
                    {bien.loyer.toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Statut</label>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                      bien.statut === 'occupé'
                        ? 'bg-green-100 text-green-800 border border-green-200'
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                    }`}
                  >
                    {bien.statut === 'occupé' ? 'Occupé' : 'Libre'}
                  </span>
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
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-sm">Aucun paiement enregistré pour ce bien</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Modal de modification */}
      <SlideOver
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Modifier le bien"
      >
        {property && (
          <EditPropertyForm
            property={property}
            onClose={() => setIsEditModalOpen(false)}
            onSuccess={() => {
              fetchProperty();
            }}
          />
        )}
      </SlideOver>

      {/* Modal de confirmation de suppression */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Confirmer la suppression</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer le bien <strong>{property?.nom}</strong> ? 
              Cette action supprimera également toutes les unités et données associées. Cette action est irréversible.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsDeleteConfirmOpen(false)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Suppression...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Supprimer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  async function fetchProperty() {
    try {
      const response = await fetch(`/api/properties/${bienId}`);
      if (!response.ok) {
        throw new Error('Propriété non trouvée');
      }
      const data = await response.json();
      setProperty(data);
    } catch (error) {
      console.error('Erreur:', error);
    }
  }

  async function handleDelete() {
    if (!property) return;

    setIsDeleting(true);
    try {
      const formData = new FormData();
      formData.append('id', property.id);

      const result = await deleteProperty(formData);

      if (result.success) {
        router.push('/biens');
      } else {
        alert(result.error || 'Erreur lors de la suppression');
        setIsDeleting(false);
        setIsDeleteConfirmOpen(false);
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Une erreur est survenue lors de la suppression');
      setIsDeleting(false);
      setIsDeleteConfirmOpen(false);
    }
  }
}

