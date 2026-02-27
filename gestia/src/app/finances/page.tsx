'use client';

import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import PaymentForm from '@/components/PaymentForm';
import { TrendingUp, TrendingDown, Download, Filter, PlusCircle, X, CheckCircle2, XCircle, Search, Calendar } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { Transaction } from '@/lib/mockData';
import { useState, useEffect, Suspense, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { useAuth } from '@/hooks/useAuth';

function SuccessMessageHandler() {
  const searchParams = useSearchParams();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const success = searchParams.get('success');
    const message = searchParams.get('message');
    
    if (success === 'true' && message) {
      setSuccessMessage(decodeURIComponent(message));
      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    }
  }, [searchParams]);

  if (!successMessage) return null;

  return (
    <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-green-600" />
        <p className="text-sm text-green-800">{successMessage}</p>
      </div>
      <button
        onClick={() => setSuccessMessage(null)}
        className="text-green-600 hover:text-green-800"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function FinancesContent() {
  const { user, loading: authLoading } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState<'mois' | 'trimestre' | 'annee'>('mois');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    statut: '' as '' | 'payé' | 'en_attente' | 'retard',
    type: '' as '' | 'Loyer' | 'Caution',
    bien: '',
    search: '',
    dateDebut: '',
    dateFin: '',
    montantMin: '',
    montantMax: '',
  });
  const [stats, setStats] = useState({
    totalRevenus: 0,
    totalEnAttente: 0,
    totalRetard: 0,
  });
  const [allProperties, setAllProperties] = useState<{ id: string; nom: string }[]>([]);

  // Fonctions de récupération avec cache intelligent
  const fetchTransactions = useCallback(async () => {
    const response = await fetch('/api/payments', {
      headers: {
        'Cache-Control': 'max-age=30', // Cache côté client pendant 30 secondes
      },
    });
    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des transactions');
    }
    return await response.json();
  }, []);

  const fetchStats = useCallback(async () => {
    const response = await fetch('/api/finances/stats', {
      headers: {
        'Cache-Control': 'max-age=30', // Cache côté client pendant 30 secondes
      },
    });
    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des statistiques');
    }
    return await response.json();
  }, []);

  const fetchProperties = useCallback(async () => {
    const response = await fetch('/api/properties', {
      headers: {
        'Cache-Control': 'max-age=60', // Cache côté client pendant 60 secondes
      },
    });
    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des biens');
    }
    const data = await response.json();
    return data || [];
  }, []);

  // Utiliser le hook de rafraîchissement automatique pour les transactions
  const { data: transactionsData, loading: transactionsLoading, refresh: refreshTransactions } = useAutoRefresh(
    fetchTransactions,
    {
      enabled: true,
      interval: 30000,
      onFocus: true,
      onVisibilityChange: true,
    }
  );

  // Utiliser le hook de rafraîchissement automatique pour les stats
  const { data: statsData, refresh: refreshStats } = useAutoRefresh(
    fetchStats,
    {
      enabled: true,
      interval: 30000,
      onFocus: true,
      onVisibilityChange: true,
    }
  );

  // Utiliser le hook de rafraîchissement automatique pour les propriétés
  const { data: propertiesData } = useAutoRefresh(
    fetchProperties,
    {
      enabled: true,
      interval: 60000, // Les propriétés changent moins souvent
      onFocus: true,
      onVisibilityChange: true,
    }
  );

  // Mettre à jour les états quand les données changent
  useEffect(() => {
    if (transactionsData) {
      setTransactions(transactionsData);
      setLoading(false);
    }
  }, [transactionsData]);

  useEffect(() => {
    if (statsData) {
      setStats(statsData);
    }
  }, [statsData]);

  useEffect(() => {
    if (propertiesData) {
      setAllProperties(propertiesData);
    }
  }, [propertiesData]);

  // Les données sont maintenant gérées automatiquement par useAutoRefresh
  // Le rafraîchissement se fait automatiquement toutes les 30 secondes
  // et quand la fenêtre reprend le focus ou devient visible

  // Fonction pour recharger les transactions (sera passée au PaymentForm)
  const handlePaymentSuccess = () => {
    setIsPaymentModalOpen(false);
    // Recharger les transactions après un court délai pour laisser le temps à la base de données
    // Utiliser les fonctions refresh du hook pour forcer un rafraîchissement immédiat
    setTimeout(() => {
      refreshTransactions();
      refreshStats();
    }, 500);
  };

  // Fonction pour obtenir les dates de début et de fin selon la période
  const getPeriodDates = (period: 'mois' | 'trimestre' | 'annee') => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = new Date(now);

    switch (period) {
      case 'mois':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;
      case 'trimestre':
        const currentQuarter = Math.floor(now.getMonth() / 3);
        startDate = new Date(now.getFullYear(), currentQuarter * 3, 1);
        endDate = new Date(now.getFullYear(), (currentQuarter + 1) * 3, 0, 23, 59, 59);
        break;
      case 'annee':
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    return { startDate, endDate };
  };

  // Obtenir la liste unique des biens pour le filtre
  // Combiner les biens des propriétés et ceux des transactions pour avoir une liste complète
  const biensFromTransactions = Array.from(new Set(transactions.map(t => t.bien).filter(Boolean)));
  const biensFromProperties = allProperties.map(p => p.nom).filter(Boolean);
  const uniqueBiens = Array.from(new Set([...biensFromProperties, ...biensFromTransactions])).sort();

  // Filtrer les transactions selon la période sélectionnée et les filtres
  const { startDate, endDate } = getPeriodDates(selectedPeriod);
  const filteredTransactions = transactions.filter((transaction) => {
    // Filtre par période (utiliser les dates personnalisées si fournies, sinon la période sélectionnée)
    const transactionDate = new Date(transaction.date);
    let periodStart = startDate;
    let periodEnd = endDate;
    
    if (filters.dateDebut) {
      const customStart = new Date(filters.dateDebut);
      customStart.setHours(0, 0, 0, 0);
      periodStart = customStart;
    }
    
    if (filters.dateFin) {
      const customEnd = new Date(filters.dateFin);
      customEnd.setHours(23, 59, 59, 999);
      periodEnd = customEnd;
    }
    
    const isInPeriod = transactionDate >= periodStart && transactionDate <= periodEnd;
    if (!isInPeriod) return false;

    // Filtre par recherche textuelle
    if (filters.search.trim()) {
      const query = filters.search.toLowerCase();
      const matchesSearch = 
        transaction.description.toLowerCase().includes(query) ||
        transaction.bien.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Filtre par statut
    if (filters.statut && transaction.statut !== filters.statut) return false;

    // Filtre par type (Loyer ou Caution)
    if (filters.type) {
      const isLoyer = transaction.description.toLowerCase().includes('loyer');
      const isCaution = transaction.description.toLowerCase().includes('caution');
      if (filters.type === 'Loyer' && !isLoyer) return false;
      if (filters.type === 'Caution' && !isCaution) return false;
    }

    // Filtre par bien
    if (filters.bien && transaction.bien !== filters.bien) return false;

    // Filtre par montant minimum
    if (filters.montantMin.trim()) {
      const montantMin = parseFloat(filters.montantMin);
      if (!isNaN(montantMin) && transaction.montant < montantMin) return false;
    }

    // Filtre par montant maximum
    if (filters.montantMax.trim()) {
      const montantMax = parseFloat(filters.montantMax);
      if (!isNaN(montantMax) && transaction.montant > montantMax) return false;
    }

    return true;
  });

  // Vérifier s'il y a des filtres actifs
  const hasActiveFilters = 
    filters.statut !== '' || 
    filters.type !== '' || 
    filters.bien !== '' ||
    filters.search.trim() !== '' ||
    filters.dateDebut !== '' ||
    filters.dateFin !== '' ||
    filters.montantMin.trim() !== '' ||
    filters.montantMax.trim() !== '';

  // Fonction pour réinitialiser les filtres
  const resetFilters = () => {
    setFilters({
      statut: '',
      type: '',
      bien: '',
      search: '',
      dateDebut: '',
      dateFin: '',
      montantMin: '',
      montantMax: '',
    });
  };

  // Calculer les statistiques pour la période filtrée
  const calculateFilteredStats = () => {
    const revenus = filteredTransactions
      .filter((t) => t.statut === 'payé')
      .reduce((sum, t) => sum + t.montant, 0);

    const enAttente = filteredTransactions
      .filter((t) => t.statut === 'en_attente')
      .reduce((sum, t) => sum + t.montant, 0);

    const retard = filteredTransactions
      .filter((t) => t.statut === 'retard')
      .reduce((sum, t) => sum + t.montant, 0);

    return { revenus, enAttente, retard };
  };

  const filteredStats = calculateFilteredStats();
  const totalRevenus = filteredStats.revenus;
  const totalEnAttente = filteredStats.enAttente;
  const totalRetard = filteredStats.retard;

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

  const formatDateForExport = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const handleExport = () => {
    if (filteredTransactions.length === 0) {
      alert('Aucune transaction à exporter pour la période sélectionnée');
      return;
    }

    // Créer les en-têtes CSV
    const headers = ['Date', 'Description', 'Bien', 'Montant (FCFA)', 'Statut'];
    
    // Créer les lignes de données avec les transactions filtrées
    const rows = filteredTransactions.map((transaction) => {
      const date = formatDateForExport(transaction.date);
      const description = transaction.description.replace(/"/g, '""'); // Échapper les guillemets
      const bien = transaction.bien.replace(/"/g, '""');
      const montant = transaction.montant.toString().replace(/\s/g, ''); // Retirer les espaces
      const statut = transaction.statut === 'payé' ? 'Payé' : transaction.statut === 'en_attente' ? 'En attente' : 'En retard';
      
      return [date, description, bien, montant, statut];
    });

    // Créer le contenu CSV
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Ajouter le BOM UTF-8 pour Excel
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // Créer le lien de téléchargement
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    
    // Générer le nom du fichier avec la période sélectionnée
    const periodLabel = selectedPeriod === 'mois' ? 'mois' : selectedPeriod === 'trimestre' ? 'trimestre' : 'annee';
    const now = new Date();
    const dateStr = now.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).replace(/\//g, '-');
    link.setAttribute('download', `transactions_${periodLabel}_${dateStr}.csv`);
    
    // Déclencher le téléchargement
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Libérer l'URL
    URL.revokeObjectURL(url);
  };


  const getStatusBadge = (statut: string) => {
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
        className={`px-3 py-1 rounded-full text-xs font-medium border ${styles[statut as keyof typeof styles]}`}
      >
        {labels[statut as keyof typeof labels]}
      </span>
    );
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
    <>
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Message de succès */}
          <Suspense fallback={null}>
            <SuccessMessageHandler />
          </Suspense>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Finances</h1>
              <p className="text-gray-600">Suivez vos revenus et dépenses</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1">
                {(['mois', 'trimestre', 'annee'] as const).map((period) => (
                  <button
                    key={period}
                    onClick={() => setSelectedPeriod(period)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      selectedPeriod === period
                        ? 'bg-[#0047AB] text-white'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {period === 'mois' ? 'Mois' : period === 'trimestre' ? 'Trimestre' : 'Année'}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setIsPaymentModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-colors shadow-sm"
              >
                <PlusCircle className="w-5 h-5" />
                <span>Enregistrer un paiement</span>
              </button>
              <button 
                onClick={handleExport}
                disabled={filteredTransactions.length === 0 || loading}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                <span>Exporter</span>
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-green-100 flex items-center justify-center">
                  <XOFIcon size={20} className="text-green-600" />
                </div>
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Revenus perçus</p>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalRevenus)}</p>
              <p className="text-sm text-green-600 mt-2">+12% vs mois dernier</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-yellow-100 flex items-center justify-center">
                  <XOFIcon size={20} className="text-yellow-600" />
                </div>
                <TrendingUp className="w-5 h-5 text-yellow-600" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">En attente</p>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalEnAttente)}</p>
              <p className="text-sm text-yellow-600 mt-2">En cours de traitement</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 rounded-lg bg-red-100 flex items-center justify-center">
                  <XOFIcon size={20} className="text-red-600" />
                </div>
                <TrendingDown className="w-5 h-5 text-red-600" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">En retard</p>
              <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalRetard)}</p>
              <p className="text-sm text-red-600 mt-2">Action requise</p>
            </div>
          </div>

          {/* Barres de filtrage */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Filtres</h2>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="text-sm text-gray-600 hover:text-gray-900 underline"
                >
                  Réinitialiser tous les filtres
                </button>
              )}
            </div>
            
            {/* Première ligne : Recherche et filtres principaux */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Barre de recherche */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Rechercher par description, bien..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                />
              </div>

              {/* Filtre par statut */}
              <select
                value={filters.statut}
                onChange={(e) => setFilters({ ...filters, statut: e.target.value as any })}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
              >
                <option value="">Tous les statuts</option>
                <option value="payé">Payé</option>
                <option value="en_attente">En attente</option>
                <option value="retard">En retard</option>
              </select>

              {/* Filtre par type */}
              <select
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
              >
                <option value="">Tous les types</option>
                <option value="Loyer">Loyer</option>
                <option value="Caution">Caution</option>
              </select>

              {/* Filtre par bien */}
              <select
                value={filters.bien || 'tous'}
                onChange={(e) => {
                  const value = e.target.value;
                  setFilters({ ...filters, bien: value === 'tous' ? '' : value });
                }}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
              >
                <option value="tous">Tous les biens</option>
                {uniqueBiens.map((bien) => (
                  <option key={bien} value={bien}>
                    {bien}
                  </option>
                ))}
              </select>
            </div>

            {/* Deuxième ligne : Dates et montants */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Filtre par date de début */}
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="date"
                  placeholder="Date de début"
                  value={filters.dateDebut}
                  onChange={(e) => setFilters({ ...filters, dateDebut: e.target.value })}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                />
              </div>

              {/* Filtre par date de fin */}
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="date"
                  placeholder="Date de fin"
                  value={filters.dateFin}
                  onChange={(e) => setFilters({ ...filters, dateFin: e.target.value })}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                />
              </div>

              {/* Filtre par montant minimum */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 whitespace-nowrap">Montant min:</label>
                <input
                  type="number"
                  placeholder="0"
                  value={filters.montantMin}
                  onChange={(e) => setFilters({ ...filters, montantMin: e.target.value })}
                  className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                  min="0"
                  step="1000"
                />
              </div>

              {/* Filtre par montant maximum */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 whitespace-nowrap">Montant max:</label>
                <input
                  type="number"
                  placeholder="∞"
                  value={filters.montantMax}
                  onChange={(e) => setFilters({ ...filters, montantMax: e.target.value })}
                  className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
                  min="0"
                  step="1000"
                />
              </div>

              {/* Badge de compteur de filtres actifs */}
              {hasActiveFilters && (
                <div className="flex items-center justify-center">
                  <span className="px-4 py-2 rounded-lg bg-[#0047AB] text-white text-sm font-medium">
                    {[
                      filters.statut,
                      filters.type,
                      filters.bien,
                      filters.search.trim(),
                      filters.dateDebut,
                      filters.dateFin,
                      filters.montantMin.trim(),
                      filters.montantMax.trim(),
                    ].filter(Boolean).length} filtre(s) actif(s)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Transactions Table */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Toutes les transactions</h2>
              <div className="flex items-center gap-3">
              </div>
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
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 border-2 border-[#0047AB] border-t-transparent rounded-full animate-spin" />
                          <span>Chargement des transactions...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        {transactions.length === 0 
                          ? 'Aucune transaction enregistrée'
                          : `Aucune transaction pour la période sélectionnée (${selectedPeriod === 'mois' ? 'mois en cours' : selectedPeriod === 'trimestre' ? 'trimestre en cours' : 'année en cours'})`
                        }
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(transaction.date)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {transaction.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        {transaction.bien}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                        {formatCurrency(transaction.montant)}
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
        </div>
      </main>

      {/* Modale d'enregistrement de paiement */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Enregistrer un paiement"
        size="md"
      >
        <PaymentForm
          onSuccess={handlePaymentSuccess}
        />
      </Modal>
    </>
  );
}

export default function FinancesPage() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <FinancesContent />
    </div>
  );
}

