'use client';

import Sidebar from '@/components/Sidebar';
import KPICard from '@/components/KPICard';
import AlerteCard from '@/components/AlerteCard';
import TransactionTable from '@/components/TransactionTable';
import FilterComponent, { BienType } from '@/components/FilterComponent';
import MapViewButton from '@/components/MapViewButton';
import { AlertCircle, PieChart, TrendingUp, Calendar } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Transaction, Alerte } from '@/lib/mockData';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';
import { useAuth } from '@/hooks/useAuth';

interface DashboardData {
  revenusMensuels: number;
  revenusLoyers: number;
  revenusCautions: number;
  revenusCommission: number;
  impayes: number;
  tauxOccupation: number;
  lateTenantsCount: number;
  tauxRecouvrement: number;
  totalEncaisse: number;
  totalTheorique: number;
  isCollecteEnCours: boolean;
  lateDayThreshold: number;
  jourActuel: number;
  transactions: Transaction[];
  alertes: Alerte[];
  error?: string;
}

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const [filteredType, setFilteredType] = useState<BienType>('tous');
  const [dateDebut, setDateDebut] = useState<string>('');
  const [dateFin, setDateFin] = useState<string>('');
  const pathname = usePathname();

  // Initialiser les dates avec le mois en cours par défaut
  useEffect(() => {
    const maintenant = new Date();
    const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0);
    
    setDateDebut(debutMois.toISOString().split('T')[0]);
    setDateFin(finMois.toISOString().split('T')[0]);
  }, []);

  // Fonction de récupération des données avec cache intelligent
  const fetchDashboardData = useCallback(async (): Promise<DashboardData> => {
    const params = new URLSearchParams();
    if (dateDebut) {
      params.append('dateDebut', dateDebut);
    }
    if (dateFin) {
      params.append('dateFin', dateFin);
    }
    
    const url = `/api/dashboard${params.toString() ? `?${params.toString()}` : ''}`;
    // Utiliser le cache du navigateur avec un timestamp pour forcer la revalidation
    const response = await fetch(url, { 
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'max-age=30', // Cache côté client pendant 30 secondes
      },
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des données');
    }
    
    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error);
    }
    
    return {
      revenusMensuels: data.revenusMensuels || 0,
      revenusLoyers: data.revenusLoyers || 0,
      revenusCautions: data.revenusCautions || 0,
      revenusCommission: data.revenusCommission || 0,
      impayes: data.impayes || 0,
      tauxOccupation: data.tauxOccupation || 0,
      lateTenantsCount: data.lateTenantsCount || 0,
      tauxRecouvrement: data.tauxRecouvrement || 100,
      totalEncaisse: data.totalEncaisse || 0,
      totalTheorique: data.totalTheorique || 0,
      isCollecteEnCours: data.isCollecteEnCours || false,
      lateDayThreshold: data.lateDayThreshold || 5,
      jourActuel: data.jourActuel || 0,
      transactions: data.transactions || [],
      alertes: data.alertes || [],
    };
  }, [dateDebut, dateFin]);

  // Utiliser le hook de rafraîchissement automatique
  const { data: dashboardData, loading, error } = useAutoRefresh<DashboardData>(
    fetchDashboardData,
    {
      enabled: true,
      interval: 30000, // Rafraîchir automatiquement toutes les 30 secondes
      onFocus: true, // Rafraîchir quand la fenêtre reprend le focus
      onVisibilityChange: true, // Rafraîchir quand l'onglet devient visible
    }
  );

  // Valeurs par défaut si pas de données
  const {
    revenusMensuels = 0,
    revenusLoyers = 0,
    revenusCautions = 0,
    revenusCommission = 0,
    impayes = 0,
    tauxOccupation = 0,
    lateTenantsCount = 0,
    tauxRecouvrement = 100,
    totalEncaisse = 0,
    totalTheorique = 0,
    isCollecteEnCours = false,
    lateDayThreshold = 5,
    jourActuel = 0,
    transactions = [],
    alertes = [],
  } = dashboardData || {};

  const handleFilterChange = useCallback((type: BienType) => {
    setFilteredType(type);
  }, []);

  // Mémoriser les transactions filtrées pour éviter les recalculs
  const filteredTransactions = useMemo(() => {
    if (filteredType === 'tous') return transactions;
    return transactions.filter((t) => {
      // Filtrer selon le type de bien si nécessaire
      return true; // Pour l'instant, on garde tous les types
    });
  }, [transactions, filteredType]);

  if (loading && !dashboardData) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-[#0047AB] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Chargement des données...</p>
          </div>
        </main>
      </div>
    );
  }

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
      
      {/* Main content */}
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
              <p className="text-gray-600">Vue d'ensemble de votre patrimoine immobilier</p>
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <FilterComponent onFilterChange={handleFilterChange} />
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-4 py-2 shadow-sm">
                <Calendar className="w-4 h-4 text-gray-500" />
                <input
                  type="date"
                  value={dateDebut}
                  onChange={(e) => setDateDebut(e.target.value)}
                  className="border-0 outline-none text-sm font-medium text-gray-700 focus:ring-0 bg-transparent"
                  title="Date de début"
                />
                <span className="text-gray-400">-</span>
                <input
                  type="date"
                  value={dateFin}
                  onChange={(e) => setDateFin(e.target.value)}
                  className="border-0 outline-none text-sm font-medium text-gray-700 focus:ring-0 bg-transparent"
                  title="Date de fin"
                />
              </div>
              <MapViewButton />
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
            <KPICard
              title="Revenus Loyers"
              value={`${revenusLoyers.toLocaleString('fr-FR')} FCFA`}
              icon={XOFIcon}
              trend="+12%"
              type="revenus"
            />
            <KPICard
              title="Revenus Cautions"
              value={`${revenusCautions.toLocaleString('fr-FR')} FCFA`}
              icon={XOFIcon}
              type="revenus"
            />
            <KPICard
              title="Revenus Commission"
              value={`${revenusCommission.toLocaleString('fr-FR')} FCFA`}
              icon={TrendingUp}
              type="revenus"
            />
            {/* Carte Impayés avec barre de recouvrement */}
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-lg ${isCollecteEnCours ? 'bg-blue-100' : 'bg-red-100'}`}>
                  <AlertCircle className={`w-6 h-6 ${isCollecteEnCours ? 'text-blue-600' : 'text-red-600'}`} />
                </div>
              </div>
              
              <div className="space-y-1 mb-4">
                <p className="text-sm font-medium text-gray-600">Impayés</p>
                {isCollecteEnCours ? (
                  <div>
                    <p className="text-2xl font-bold text-blue-600 mb-1">Collecte en cours</p>
                    <p className="text-xs text-gray-500">
                      Jour {jourActuel} / {lateDayThreshold} - Période de collecte active
                    </p>
                  </div>
                ) : (
                  <p className="text-3xl font-bold text-gray-900">
                    {impayes.toLocaleString('fr-FR')} FCFA
                  </p>
                )}
              </div>

              {/* Barre de progression du taux de recouvrement */}
              {!isCollecteEnCours && (
                <div className="mt-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">Taux de Recouvrement</span>
                    <span className="text-gray-400">
                      {totalEncaisse.toLocaleString('fr-FR')} / {totalTheorique.toLocaleString('fr-FR')} FCFA
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-500 ${
                        tauxRecouvrement < 50 
                          ? 'bg-red-500' 
                          : tauxRecouvrement < 90 
                          ? 'bg-orange-400' 
                          : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(tauxRecouvrement, 100)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {tauxRecouvrement}% encaissé
                  </p>
                </div>
              )}
            </div>
            <KPICard
              title="En retard"
              value={lateTenantsCount.toString()}
              icon={AlertCircle}
              type="impayes"
            />
            <KPICard
              title="Taux d'occupation"
              value={`${tauxOccupation}%`}
              icon={PieChart}
              type="occupation"
              percentage={tauxOccupation}
            />
          </div>

          {/* Alertes Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900">Alertes</h2>
            {alertes.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {alertes.map((alerte) => (
                  <AlerteCard key={alerte.id} alerte={alerte} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
                <p className="text-gray-600">Aucune alerte pour le moment</p>
              </div>
            )}
          </div>

          {/* Transactions Table */}
          <div>
            <TransactionTable transactions={filteredTransactions} />
          </div>
        </div>
      </main>
    </div>
  );
}
