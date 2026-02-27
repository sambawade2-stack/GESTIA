'use client';

import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import EnregistrerPaiementModal from '@/components/EnregistrerPaiementModal';
import RelanceGrouped from '@/components/RelanceGrouped';
import { 
  AlertTriangle, 
  Users, 
  Shield, 
  Bell, 
  Building2,
  Filter,
  ChevronDown,
  MessageCircle,
  Send,
  Search
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { useAuth } from '@/hooks/useAuth';

// Interface pour les reliquats
interface Reliquat {
  id: string;
  occupantId: string;
  occupantNom: string;
  bienId: string;
  bienNom: string;
  sousUniteId?: string;
  sousUniteNom?: string;
  loyerMensuel: number;
  dejaVerse: number;
  reliquat: number;
  dernierVersement: string;
  maisonParent?: string;
  maisonParentId?: string;
  telephone?: string;
}

export default function ImpayesPage() {
  const { user, loading: authLoading } = useAuth();
  const [selectedMaison, setSelectedMaison] = useState<string>('toutes');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [urgenceFilter, setUrgenceFilter] = useState<'toutes' | 'haute' | 'moyenne'>('toutes');
  const [montantMinFilter, setMontantMinFilter] = useState<string>('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedReliquat, setSelectedReliquat] = useState<Reliquat | null>(null);
  const [reliquats, setReliquats] = useState<Reliquat[]>([]);
  const [stats, setStats] = useState({
    detteTotale: 0,
    nombreLocataires: 0,
    cautionsSecurisees: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showRelanceGrouped, setShowRelanceGrouped] = useState(false);
  const [lateDayThreshold, setLateDayThreshold] = useState(5);

  // Fonction de récupération des données avec cache intelligent
  const fetchData = useCallback(async () => {
    const response = await fetch('/api/impayes', {
      headers: {
        'Cache-Control': 'max-age=30', // Cache côté client pendant 30 secondes
      },
    });
    if (!response.ok) {
      throw new Error('Erreur lors du chargement des données');
    }
    const data = await response.json();
    return {
      reliquats: data.reliquats || [],
      stats: data.stats || {
        detteTotale: 0,
        nombreLocataires: 0,
        cautionsSecurisees: 0,
      },
    };
  }, []);

  // Charger la configuration de l'agence (seuil de retard)
  const fetchAgencyConfig = useCallback(async () => {
    const response = await fetch('/api/agency-config', {
      headers: {
        'Cache-Control': 'max-age=60', // Cache côté client pendant 60 secondes
      },
    });
    if (!response.ok) {
      throw new Error('Erreur lors du chargement de la configuration');
    }
    const data = await response.json();
    return data.lateDayThreshold || 5;
  }, []);

  // Utiliser le hook de rafraîchissement automatique pour les impayés
  const { data: impayesData, loading: isLoading, refresh: refreshImpayes } = useAutoRefresh(
    fetchData,
    {
      enabled: true,
      interval: 30000, // Rafraîchir automatiquement toutes les 30 secondes
      onFocus: true,
      onVisibilityChange: true,
    }
  );

  // Utiliser le hook de rafraîchissement automatique pour la config
  const { data: configData } = useAutoRefresh(
    fetchAgencyConfig,
    {
      enabled: true,
      interval: 60000, // La config change rarement
      onFocus: true,
      onVisibilityChange: true,
    }
  );

  // Mettre à jour les états quand les données changent
  useEffect(() => {
    if (impayesData) {
      setReliquats(impayesData.reliquats);
      setStats(impayesData.stats);
      setLoading(false);
    }
  }, [impayesData]);

  useEffect(() => {
    if (configData !== undefined) {
      setLateDayThreshold(configData);
    }
  }, [configData]);

  // Filtrer les reliquats par tous les critères
  const filteredReliquats = useMemo(() => {
    let filtered = reliquats;

    // Filtre par maison
    if (selectedMaison !== 'toutes') {
      filtered = filtered.filter((r) => r.maisonParentId === selectedMaison);
    }

    // Filtre par recherche (occupant, bien)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((r) => 
        r.occupantNom.toLowerCase().includes(query) ||
        r.bienNom.toLowerCase().includes(query) ||
        (r.sousUniteNom && r.sousUniteNom.toLowerCase().includes(query)) ||
        (r.maisonParent && r.maisonParent.toLowerCase().includes(query))
      );
    }

    // Filtre par urgence
    if (urgenceFilter !== 'toutes') {
      filtered = filtered.filter((r) => {
        const urgence = getUrgence(r.dernierVersement);
        return urgence === urgenceFilter;
      });
    }

    // Filtre par montant minimum
    if (montantMinFilter.trim()) {
      const montantMin = parseFloat(montantMinFilter);
      if (!isNaN(montantMin) && montantMin > 0) {
        filtered = filtered.filter((r) => r.reliquat >= montantMin);
      }
    }

    return filtered;
  }, [selectedMaison, searchQuery, urgenceFilter, montantMinFilter, reliquats]);

  // Obtenir la liste des maisons parent
  const maisonsParent = useMemo(() => {
    const maisons = new Set<string>();
    reliquats.forEach((r) => {
      if (r.maisonParent && r.maisonParentId) {
        maisons.add(r.maisonParentId);
      }
    });
    return Array.from(maisons).map((id) => {
      const reliquat = reliquats.find((r) => r.maisonParentId === id);
      return {
        id,
        nom: reliquat?.maisonParent || '',
      };
    });
  }, [reliquats]);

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

  // Calculer l'urgence basée sur la date du dernier versement
  const getUrgence = (dateVersement: string): 'haute' | 'moyenne' => {
    const dateVersementObj = new Date(dateVersement);
    const aujourdhui = new Date();
    const joursEcoules = Math.floor((aujourdhui.getTime() - dateVersementObj.getTime()) / (1000 * 60 * 60 * 24));
    
    return joursEcoules > 5 ? 'haute' : 'moyenne';
  };

  // Générer le message WhatsApp pré-rempli avec le seuil de retard
  const generateWhatsAppMessage = (reliquat: Reliquat): string => {
    const maintenant = new Date();
    const moisActuel = maintenant.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const montantFormate = reliquat.reliquat.toLocaleString('fr-FR');
    
    // Message professionnel avec formatage (astérisques pour le gras dans WhatsApp)
    const message = `Bonjour *${reliquat.occupantNom}*,%0A%0A` +
      `Le délai de paiement pour le mois de *${moisActuel}* était fixé au *${lateDayThreshold}* du mois.%0A` +
      `Ce délai étant dépassé, nous constatons que votre loyer de *${montantFormate} FCFA* n'est pas encore régularisé.%0A%0A` +
      `Merci de faire le nécessaire rapidement.%0A%0A` +
      `L'équipe GESTIA.`;
    
    return message;
  };

  // Obtenir le numéro de téléphone de l'occupant
  const getOccupantPhone = (reliquat: Reliquat): string => {
    if (reliquat.telephone) {
      // Extraire les chiffres du numéro de téléphone
      return reliquat.telephone.replace(/\D/g, '');
    }
    // Numéro par défaut si non trouvé
    return '221771234567';
  };

  const handleWhatsApp = (reliquat: Reliquat) => {
    const phone = getOccupantPhone(reliquat);
    const message = generateWhatsAppMessage(reliquat);
    const whatsappUrl = `https://wa.me/${phone}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleRelancer = (reliquat: Reliquat) => {
    // Utiliser la même fonction WhatsApp avec le message amélioré
    const phone = getOccupantPhone(reliquat);
    const message = generateWhatsAppMessage(reliquat);
    const whatsappUrl = `https://wa.me/${phone}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleEncaisser = (reliquat: Reliquat) => {
    setSelectedReliquat(reliquat);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSuccess = async () => {
    console.log('Paiement du reliquat enregistré');
    setSelectedReliquat(null);
    setIsPaymentModalOpen(false);
    // Rafraîchir les données immédiatement en utilisant la fonction refresh du hook
    setTimeout(() => {
      refreshImpayes();
    }, 500);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0047AB] mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Gestion des Impayés et Reliquats</h1>
              <p className="text-gray-600">Suivez et recouvrez les dettes en attente</p>
            </div>
            
            <div className="flex flex-col gap-4">
              {/* Première ligne : Boutons et filtres principaux */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Bouton Relance Groupée */}
                <button
                  onClick={() => setShowRelanceGrouped(!showRelanceGrouped)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#25D366] text-white font-medium hover:bg-[#20BA5A] transition-colors shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>Relance Groupée</span>
                </button>
                
                {/* Filtre par Maison */}
                <div className="flex items-center gap-2">
                  <Filter className="w-5 h-5 text-gray-600" />
                  <select
                    value={selectedMaison}
                    onChange={(e) => setSelectedMaison(e.target.value)}
                    className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                  >
                    <option value="toutes">Toutes les maisons</option>
                    {maisonsParent.map((maison) => (
                      <option key={maison.id} value={maison.id}>
                        {maison.nom}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filtre par urgence */}
                <select
                  value={urgenceFilter}
                  onChange={(e) => setUrgenceFilter(e.target.value as typeof urgenceFilter)}
                  className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                >
                  <option value="toutes">Toutes urgences</option>
                  <option value="haute">Urgence haute</option>
                  <option value="moyenne">Urgence moyenne</option>
                </select>
              </div>

              {/* Deuxième ligne : Recherche et filtre par montant */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* Barre de recherche */}
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher par occupant, bien..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                  />
                </div>

                {/* Filtre par montant minimum */}
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-600 whitespace-nowrap">Montant min:</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={montantMinFilter}
                    onChange={(e) => setMontantMinFilter(e.target.value)}
                    className="w-32 px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                    min="0"
                    step="1000"
                  />
                  <span className="text-sm text-gray-500">FCFA</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section Relance Groupée */}
          {showRelanceGrouped && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Relance Groupée - Occupants en Retard
                </h2>
                <button
                  onClick={() => setShowRelanceGrouped(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
              <RelanceGrouped />
            </div>
          )}

          {/* Statistiques */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Dette Totale */}
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-red-100">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Dette Totale à Recouvrer</p>
              <p className="text-3xl font-bold text-red-600">
                {formatCurrency(
                  filteredReliquats.reduce((sum, r) => sum + r.reliquat, 0)
                )}
              </p>
            </div>

            {/* Nombre de Locataires */}
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-orange-100">
                  <Users className="w-6 h-6 text-orange-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Nombre de Locataires en Retard</p>
              <p className="text-3xl font-bold text-gray-900">
                {filteredReliquats.length}
              </p>
            </div>

            {/* Cautions Sécurisées */}
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-green-100">
                  <Shield className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Cautions Sécurisées</p>
              <p className="text-3xl font-bold text-green-600">
                {formatCurrency(stats.cautionsSecurisees)}
              </p>
            </div>
          </div>

          {/* Tableau des Reliquats */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Tableau des Reliquats</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Urgence
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Locataire
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Loyer Mensuel
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Déjà Versé
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reliquat
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dernier Versement
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                        <p className="text-sm">Chargement des données...</p>
                      </td>
                    </tr>
                  ) : filteredReliquats.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                        <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                        <p className="text-sm">Aucun reliquat trouvé pour cette sélection</p>
                      </td>
                    </tr>
                  ) : (
                    filteredReliquats.map((reliquat) => {
                      const urgence = getUrgence(reliquat.dernierVersement);
                      return (
                        <tr
                          key={reliquat.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          {/* Colonne Urgence */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center justify-center">
                              <div
                                className={`w-3 h-3 rounded-full ${
                                  urgence === 'haute'
                                    ? 'bg-red-500 shadow-lg shadow-red-500/50'
                                    : 'bg-orange-500 shadow-lg shadow-orange-500/50'
                                }`}
                                title={urgence === 'haute' ? 'Reliquat de plus de 5 jours' : 'Reliquat récent'}
                              />
                            </div>
                          </td>
                          {/* Locataire */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {reliquat.occupantNom}
                              </div>
                              <div className="text-xs text-gray-500">
                                {reliquat.sousUniteNom || reliquat.bienNom}
                              </div>
                            </div>
                          </td>
                          {/* Loyer Mensuel */}
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                            {formatCurrency(reliquat.loyerMensuel)}
                          </td>
                          {/* Déjà Versé */}
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                            {formatCurrency(reliquat.dejaVerse)}
                          </td>
                          {/* Reliquat */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="text-sm font-bold text-red-600">
                              {formatCurrency(reliquat.reliquat)}
                            </span>
                          </td>
                          {/* Dernier Versement */}
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                            {formatDate(reliquat.dernierVersement)}
                          </td>
                          {/* Actions */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleWhatsApp(reliquat)}
                                className="p-1.5 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors"
                                title="Envoyer un message WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleRelancer(reliquat)}
                                className="p-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
                                title="Relancer le locataire"
                              >
                                <Bell className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEncaisser(reliquat)}
                                className="p-1.5 rounded-lg bg-green-600 text-white hover:bg-green-700 transition-colors"
                                title="Encaisser le reste"
                              >
                                <XOFIcon size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* Modale d'encaissement */}
      {isPaymentModalOpen && (
        <Modal
          isOpen={isPaymentModalOpen}
          onClose={() => {
            setIsPaymentModalOpen(false);
            setSelectedReliquat(null);
          }}
          title="Encaisser le reliquat"
          size="md"
        >
          <EnregistrerPaiementModal
            isOpen={isPaymentModalOpen}
            onClose={() => {
              setIsPaymentModalOpen(false);
              setSelectedReliquat(null);
            }}
            onSuccess={handlePaymentSuccess}
            prefillData={selectedReliquat ? {
              occupantNom: selectedReliquat.occupantNom,
              montant: selectedReliquat.reliquat,
              bienId: selectedReliquat.bienId,
              sousUniteId: selectedReliquat.sousUniteId,
            } : undefined}
          />
        </Modal>
      )}
    </div>
  );
}

