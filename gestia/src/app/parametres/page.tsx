'use client';

import Sidebar from '@/components/Sidebar';
import { User, Bell, Shield, CreditCard, Globe, Save, Calendar, Users } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getAgencyConfig, updateLateDayThreshold, updateAgencyName, updateCommissionRate } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import UserManagement from '@/components/UserManagement';
import { useAuth } from '@/hooks/useAuth';

export default function ParametresPage() {
  // Vérifier l'authentification
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    push: true,
  });

  const [preferences, setPreferences] = useState({
    langue: 'fr',
    devise: 'XOF',
    timezone: 'Africa/Dakar',
  });

  const [agencyName, setAgencyName] = useState('GESTIA');
  const [lateDayThreshold, setLateDayThreshold] = useState(5);
  const [commissionRate, setCommissionRate] = useState(10);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingAgencyName, setIsSavingAgencyName] = useState(false);
  const [isSavingCommissionRate, setIsSavingCommissionRate] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saveAgencyNameMessage, setSaveAgencyNameMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saveCommissionRateMessage, setSaveCommissionRateMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Charger la configuration au montage
  useEffect(() => {
    async function loadConfig() {
      try {
        const result = await getAgencyConfig();
        if (result.success && result.config) {
          setAgencyName(result.config.agencyName || 'GESTIA');
          setLateDayThreshold(result.config.lateDayThreshold);
          setCommissionRate(result.config.commissionRate || 10);
        }
      } catch (error) {
        console.error('Erreur lors du chargement de la configuration:', error);
      } finally {
        setIsLoadingConfig(false);
      }
    }
    loadConfig();
  }, []);

  const handleNotificationChange = (key: keyof typeof notifications) => {
    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSaveLateDayThreshold = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    
    const formData = new FormData();
    formData.append('lateDayThreshold', lateDayThreshold.toString());
    
    const result = await updateLateDayThreshold(formData);
    
    if (result.success) {
      setSaveMessage({ type: 'success', text: 'Jour de retard mis à jour avec succès' });
      router.refresh();
      setTimeout(() => setSaveMessage(null), 3000);
    } else {
      setSaveMessage({ type: 'error', text: result.error || 'Erreur lors de la sauvegarde' });
    }
    
    setIsSaving(false);
  };

  const handleSaveAgencyName = async () => {
    setIsSavingAgencyName(true);
    setSaveAgencyNameMessage(null);
    
    const formData = new FormData();
    formData.append('agencyName', agencyName);
    
    const result = await updateAgencyName(formData);
    
    if (result.success) {
      setSaveAgencyNameMessage({ type: 'success', text: 'Nom de l\'agence mis à jour avec succès' });
      router.refresh();
      setTimeout(() => setSaveAgencyNameMessage(null), 3000);
    } else {
      setSaveAgencyNameMessage({ type: 'error', text: result.error || 'Erreur lors de la sauvegarde' });
    }
    
    setIsSavingAgencyName(false);
  };

  const handleSaveCommissionRate = async () => {
    setIsSavingCommissionRate(true);
    setSaveCommissionRateMessage(null);
    
    const formData = new FormData();
    formData.append('commissionRate', commissionRate.toString());
    
    const result = await updateCommissionRate(formData);
    
    if (result.success) {
      setSaveCommissionRateMessage({ type: 'success', text: 'Taux de commission mis à jour avec succès' });
      router.refresh();
      setTimeout(() => setSaveCommissionRateMessage(null), 3000);
    } else {
      setSaveCommissionRateMessage({ type: 'error', text: result.error || 'Erreur lors de la sauvegarde' });
    }
    
    setIsSavingCommissionRate(false);
  };

  // Afficher un loader pendant la vérification d'authentification
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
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
        <div className="p-8 lg:p-12 space-y-12">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Paramètres</h1>
            <p className="text-gray-600">Gérez vos préférences et paramètres de compte</p>
          </div>

          {/* Profile Section */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0047AB]/10">
                  <User className="w-5 h-5 text-[#0047AB]" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Profil</h2>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom complet
                  </label>
                  <input
                    type="text"
                    defaultValue="Admin GESTIA"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    defaultValue="admin@gestia.fr"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    defaultValue="+33 1 23 45 67 89"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Entreprise
                  </label>
                  <input
                    type="text"
                    defaultValue="GESTIA"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                  />
                </div>
              </div>
              <button className="px-6 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors flex items-center gap-2">
                <Save className="w-4 h-4" />
                <span>Enregistrer les modifications</span>
              </button>
            </div>
          </div>

          {/* Notifications Section */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0047AB]/10">
                  <Bell className="w-5 h-5 text-[#0047AB]" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="font-medium text-gray-900">Notifications par email</p>
                  <p className="text-sm text-gray-600">Recevez des notifications importantes par email</p>
                </div>
                <button
                  onClick={() => handleNotificationChange('email')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.email ? 'bg-[#0047AB]' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.email ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="font-medium text-gray-900">Notifications SMS</p>
                  <p className="text-sm text-gray-600">Recevez des alertes urgentes par SMS</p>
                </div>
                <button
                  onClick={() => handleNotificationChange('sms')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.sms ? 'bg-[#0047AB]' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.sms ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-gray-900">Notifications push</p>
                  <p className="text-sm text-gray-600">Recevez des notifications dans le navigateur</p>
                </div>
                <button
                  onClick={() => handleNotificationChange('push')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.push ? 'bg-[#0047AB]' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.push ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Preferences Section */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0047AB]/10">
                  <Globe className="w-5 h-5 text-[#0047AB]" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Préférences</h2>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Langue
                </label>
                <select
                  value={preferences.langue}
                  onChange={(e) => setPreferences({ ...preferences, langue: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Devise
                </label>
                <select
                  value={preferences.devise}
                  onChange={(e) => setPreferences({ ...preferences, devise: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                >
                  <option value="XOF">XOF (FCFA)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fuseau horaire
                </label>
                <select
                  value={preferences.timezone}
                  onChange={(e) => setPreferences({ ...preferences, timezone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
                >
                  <option value="Africa/Dakar">Africa/Dakar (UTC+0)</option>
                  <option value="Europe/Paris">Europe/Paris (UTC+1)</option>
                  <option value="Europe/London">Europe/London (UTC+0)</option>
                  <option value="America/New_York">America/New_York (UTC-5)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Configuration Agence Section */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0047AB]/10">
                  <Calendar className="w-5 h-5 text-[#0047AB]" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Configuration Agence</h2>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {/* Nom de l'agence */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">
                  Nom de l'Agence
                </label>
                <p className="text-sm text-gray-600 mb-4">
                  Ce nom apparaîtra sur tous vos documents PDF (reçus de paiement, détails du bail, etc.).
                </p>
                <div className="flex items-center gap-4">
                  <input
                    type="text"
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    disabled={isLoadingConfig || isSavingAgencyName}
                    maxLength={100}
                    className="flex-1 px-4 py-3 text-lg font-bold border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-[#0047AB] outline-none transition-all disabled:bg-gray-50 disabled:cursor-not-allowed"
                    placeholder="Nom de votre agence"
                  />
                </div>
                {saveAgencyNameMessage && (
                  <div className={`mt-4 p-3 rounded-lg ${
                    saveAgencyNameMessage.type === 'success' 
                      ? 'bg-green-50 text-green-800 border border-green-200' 
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}>
                    {saveAgencyNameMessage.text}
                  </div>
                )}
                <button
                  onClick={handleSaveAgencyName}
                  disabled={isLoadingConfig || isSavingAgencyName || !agencyName.trim()}
                  className="mt-4 px-6 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingAgencyName ? 'Enregistrement...' : 'Enregistrer le nom'}</span>
                </button>
              </div>

              {/* Séparateur */}
              <div className="border-t border-gray-200 pt-6"></div>

              {/* Taux de commission */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">
                  Taux de Commission
                </label>
                <p className="text-sm text-gray-600 mb-4">
                  Définissez le pourcentage de commission que l'agence perçoit sur chaque paiement de loyer. 
                  Ce taux sera appliqué automatiquement lors de l'inclusion des frais d'agence.
                </p>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1 max-w-xs">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <CreditCard className="w-5 h-5 text-gray-400" />
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(parseFloat(e.target.value) || 10)}
                      disabled={isLoadingConfig || isSavingCommissionRate}
                      className="w-full pl-12 pr-4 py-3 text-lg font-bold text-center border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-[#0047AB] outline-none transition-all disabled:bg-gray-50 disabled:cursor-not-allowed"
                    />
                  </div>
                  <span className="text-sm text-gray-600 font-medium">%</span>
                </div>
                {saveCommissionRateMessage && (
                  <div className={`mt-4 p-3 rounded-lg ${
                    saveCommissionRateMessage.type === 'success' 
                      ? 'bg-green-50 text-green-800 border border-green-200' 
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}>
                    {saveCommissionRateMessage.text}
                  </div>
                )}
                <button
                  onClick={handleSaveCommissionRate}
                  disabled={isLoadingConfig || isSavingCommissionRate}
                  className="mt-4 px-6 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingCommissionRate ? 'Enregistrement...' : 'Enregistrer le taux'}</span>
                </button>
              </div>

              {/* Séparateur */}
              <div className="border-t border-gray-200 pt-6"></div>

              {/* Jour de retard */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">
                  Jour de Retard
                </label>
                <p className="text-sm text-gray-600 mb-4">
                  Définissez le jour du mois à partir duquel les loyers sont considérés en retard. 
                  Avant ce jour, la carte "Impayés" affichera "Collecte en cours".
                </p>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1 max-w-xs">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Calendar className="w-5 h-5 text-gray-400" />
                    </div>
                    <input
                      type="number"
                      min="1"
                      max="28"
                      value={lateDayThreshold}
                      onChange={(e) => setLateDayThreshold(parseInt(e.target.value) || 5)}
                      disabled={isLoadingConfig || isSaving}
                      className="w-full pl-12 pr-4 py-3 text-lg font-bold text-center border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-[#0047AB] outline-none transition-all disabled:bg-gray-50 disabled:cursor-not-allowed"
                    />
                  </div>
                  <span className="text-sm text-gray-600 font-medium">jour du mois</span>
                </div>
                {saveMessage && (
                  <div className={`mt-4 p-3 rounded-lg ${
                    saveMessage.type === 'success' 
                      ? 'bg-green-50 text-green-800 border border-green-200' 
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}>
                    {saveMessage.text}
                  </div>
                )}
                <button
                  onClick={handleSaveLateDayThreshold}
                  disabled={isLoadingConfig || isSaving}
                  className="mt-4 px-6 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Enregistrement...' : 'Enregistrer'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Administration Section - UNIQUEMENT POUR ADMIN */}
          {user?.role === 'ADMIN' && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-[#0047AB]/10">
                    <Users className="w-5 h-5 text-[#0047AB]" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">Administration</h2>
                </div>
              </div>
              <div className="p-6">
                <UserManagement />
              </div>
            </div>
          )}

          {/* Security Section */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#0047AB]/10">
                  <Shield className="w-5 h-5 text-[#0047AB]" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Sécurité</h2>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <button className="w-full sm:w-auto px-6 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors">
                Changer le mot de passe
              </button>
              <button className="w-full sm:w-auto px-6 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors">
                Activer l'authentification à deux facteurs
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

