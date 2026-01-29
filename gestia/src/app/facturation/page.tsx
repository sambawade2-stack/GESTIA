'use client';

import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import EnregistrerPaiementModal from '@/components/EnregistrerPaiementModal';
import { 
  CheckCircle, 
  XCircle, 
  FileText, 
  Download, 
  Calendar,
  Filter,
  Building2,
  Store,
  UtensilsCrossed,
  Home,
  Plus
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { Facture } from '@/lib/mockData';
import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';

type StatutFacture = Facture['statut'];
type TypeBienFilter = 'tous' | 'maison' | 'magasin' | 'cantine';

export default function FacturationPage() {
  const [selectedMonth, setSelectedMonth] = useState('2024-01');
  const [filterProprietaire, setFilterProprietaire] = useState('tous');
  const [filterTypeBien, setFilterTypeBien] = useState<TypeBienFilter>('tous');
  const [isPaiementModalOpen, setIsPaiementModalOpen] = useState(false);
  const [factures, setFactures] = useState<Facture[]>([]);
  const [biens, setBiens] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      // TODO: Récupérer les factures depuis l'API quand elle sera disponible
      // const facturesResponse = await fetch('/api/factures', { cache: 'no-store' });
      // if (facturesResponse.ok) {
      //   const facturesData = await facturesResponse.json();
      //   setFactures(facturesData);
      // }
      
      const biensResponse = await fetch('/api/properties', {
        headers: {
          'Cache-Control': 'max-age=60', // Cache côté client pendant 60 secondes
        },
      });
      if (biensResponse.ok) {
        const biensData = await biensResponse.json();
        setBiens(biensData);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Recharger les données quand la fenêtre reprend le focus
  useEffect(() => {
    const handleFocus = () => {
      fetchData();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  // Calculer les statistiques
  const stats = useMemo(() => {
    const totalAPercevoir = factures.reduce((sum, f) => sum + f.montant, 0);
    const totalEncaisse = factures
      .filter((f) => f.statut === 'payé')
      .reduce((sum, f) => sum + f.montant, 0);
    const resteARecouvrer = totalAPercevoir - totalEncaisse;
    const pourcentagePaye = totalAPercevoir > 0 
      ? (totalEncaisse / totalAPercevoir) * 100 
      : 0;

    return {
      totalAPercevoir,
      totalEncaisse,
      resteARecouvrer,
      pourcentagePaye,
    };
  }, [factures]);

  // Filtrer les factures
  const filteredFactures = useMemo(() => {
    let filtered = factures;

    if (filterTypeBien !== 'tous') {
      filtered = filtered.filter((f) => {
        const bien = biens.find((b) => b.nom === f.bien);
        return bien?.type === filterTypeBien;
      });
    }

    // Note: Le filtre propriétaire nécessiterait des données supplémentaires
    // Pour l'instant, on le laisse comme placeholder

    return filtered;
  }, [factures, biens, filterTypeBien]);

  const getStatutBadge = (statut: StatutFacture) => {
    const styles = {
      brouillon: 'bg-gray-100 text-gray-800 border-gray-200',
      envoyé: 'bg-blue-100 text-blue-800 border-blue-200',
      payé: 'bg-green-100 text-green-800 border-green-200',
      en_retard: 'bg-red-100 text-red-800 border-red-200',
    };

    const labels = {
      brouillon: 'Brouillon',
      envoyé: 'Envoyé',
      payé: 'Payé',
      en_retard: 'En Retard',
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-medium border ${styles[statut]}`}
      >
        {labels[statut]}
      </span>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount).replace(/\u202F/g, ' ') + ' FCFA';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getBienDisplay = (facture: Facture) => {
    return facture.bienNom || facture.bien || 'N/A';
  };

  const handleGenererFactures = () => {
    // Ici, vous ajouteriez la logique pour générer les factures
    console.log('Génération des factures pour', selectedMonth);
    alert('Génération des factures en cours...');
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Finances & Facturation</h1>
            <p className="text-gray-600">Gérez vos factures et suivez vos encaissements</p>
          </div>

          {/* Barre de progression */}
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-gray-700">
                  Progression des paiements du mois
                </span>
              </div>
              <span className="text-lg font-bold text-gray-900">
                {stats.pourcentagePaye.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3">
              <div
                className="bg-[#0047AB] h-3 rounded-full transition-all duration-500"
                style={{ width: `${stats.pourcentagePaye}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-2 text-xs text-gray-600">
              <span>{formatCurrency(stats.totalEncaisse)} encaissé</span>
              <span>{formatCurrency(stats.totalAPercevoir)} au total</span>
            </div>
          </div>

          {/* Barre d'Action */}
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-gray-500" />
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                  />
                </div>
              </div>
              <button
                onClick={handleGenererFactures}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors shadow-sm"
              >
                <FileText className="w-5 h-5" />
                <span>Générer les factures du mois</span>
              </button>
            </div>
          </div>

          {/* Résumé Financier */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-blue-100 flex items-center justify-center">
                  <XOFIcon size={20} className="text-blue-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total à percevoir</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.totalAPercevoir)}
              </p>
              <p className="text-xs text-gray-500 mt-2">Somme de tous les loyers actifs</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-green-100">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Total encaissé</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.totalEncaisse)}
              </p>
              <p className="text-xs text-green-600 mt-2">
                {stats.pourcentagePaye.toFixed(1)}% du total
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-red-100">
                  <XCircle className="w-6 h-6 text-red-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Reste à recouvrer</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(stats.resteARecouvrer)}
              </p>
              <p className="text-xs text-red-600 mt-2">En attente de paiement</p>
            </div>
          </div>

          {/* Filtres rapides */}
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">Filtres :</span>
              </div>
              
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Type de bien</label>
                <select
                  value={filterTypeBien}
                  onChange={(e) => setFilterTypeBien(e.target.value as TypeBienFilter)}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                >
                  <option value="tous">Tous</option>
                  <option value="maison">Maisons</option>
                  <option value="magasin">Magasins</option>
                  <option value="cantine">Cantines</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Propriétaire</label>
                <select
                  value={filterProprietaire}
                  onChange={(e) => setFilterProprietaire(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                >
                  <option value="tous">Tous</option>
                  <option value="proprietaire1">Propriétaire 1</option>
                  <option value="proprietaire2">Propriétaire 2</option>
                </select>
              </div>
            </div>
          </div>

          {/* Liste de Facturation */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">
                Liste des factures ({filteredFactures.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Bien
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Occupant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {filteredFactures.map((facture) => (
                    <tr
                      key={facture.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {getBienDisplay(facture)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Date: {formatDate(facture.date || facture.dateEmission || new Date().toISOString())}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{facture.occupant}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">
                          {formatCurrency(facture.montant)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Montant: {formatCurrency(facture.montant)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatutBadge(facture.statut)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          href={`/facturation/${facture.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0047AB] text-white text-sm font-medium hover:bg-[#003d8f] transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>PDF</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* Modale d'enregistrement de paiement */}
      <Modal
        isOpen={isPaiementModalOpen}
        onClose={() => setIsPaiementModalOpen(false)}
        title="Enregistrer un paiement"
        size="md"
      >
        <EnregistrerPaiementModal
          isOpen={isPaiementModalOpen}
          onClose={() => setIsPaiementModalOpen(false)}
          onSuccess={() => {
            // Ici, vous pourriez rafraîchir les données ou afficher un message de succès
            console.log('Paiement enregistré avec succès');
            // Peut-être rafraîchir la liste des factures
          }}
        />
      </Modal>
    </div>
  );
}

