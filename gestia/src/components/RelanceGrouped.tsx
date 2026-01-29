'use client';

import { useState, useEffect } from 'react';
import { MessageCircle, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Retardataire {
  id: string;
  nom: string;
  telephone: string;
  bienNom: string;
  uniteNom: string;
  loyerMensuel: number;
  mois: string;
}

export default function RelanceGrouped() {
  const [retardataires, setRetardataires] = useState<Retardataire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [relancesEnvoyees, setRelancesEnvoyees] = useState<Set<string>>(new Set());
  const [lateDayThreshold, setLateDayThreshold] = useState(5);

  useEffect(() => {
    async function fetchRetardataires() {
      try {
        const response = await fetch('/api/relances');
        if (!response.ok) {
          throw new Error('Erreur lors du chargement des retardataires');
        }
        const data = await response.json();
        setRetardataires(data.retardataires || []);
      } catch (err) {
        setError('Impossible de charger les retardataires');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    async function fetchAgencyConfig() {
      try {
        const response = await fetch('/api/agency-config', {
          headers: {
            'Cache-Control': 'max-age=60', // Cache côté client pendant 60 secondes
          },
        });
        if (response.ok) {
          const data = await response.json();
          setLateDayThreshold(data.lateDayThreshold || 5);
        }
      } catch (error) {
        console.error('Erreur lors du chargement de la configuration:', error);
      }
    }

    fetchRetardataires();
    fetchAgencyConfig();
  }, []);

  const generateWhatsAppMessage = (retardataire: Retardataire): string => {
    const montantFormate = retardataire.loyerMensuel.toLocaleString('fr-FR');
    
    // Message professionnel avec formatage (astérisques pour le gras dans WhatsApp)
    const message = `Bonjour *${retardataire.nom}*,%0A%0A` +
      `Le délai de paiement pour le mois de *${retardataire.mois}* était fixé au *${lateDayThreshold}* du mois.%0A` +
      `Ce délai étant dépassé, nous constatons que votre loyer de *${montantFormate} FCFA* n'est pas encore régularisé.%0A%0A` +
      `Merci de faire le nécessaire rapidement.%0A%0A` +
      `L'équipe GESTIA.`;
    
    return message;
  };

  const handleRelancer = (retardataire: Retardataire) => {
    if (!retardataire.telephone) {
      alert(`Aucun numéro de téléphone disponible pour ${retardataire.nom}`);
      return;
    }

    const message = generateWhatsAppMessage(retardataire);
    const whatsappUrl = `https://wa.me/${retardataire.telephone}?text=${message}`;
    
    // Ouvrir WhatsApp dans une nouvelle fenêtre
    window.open(whatsappUrl, '_blank');
    
    // Marquer comme relancé
    setRelancesEnvoyees((prev) => new Set(prev).add(retardataire.id));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[#0047AB]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <p className="text-sm text-red-800">{error}</p>
      </div>
    );
  }

  if (retardataires.length === 0) {
    return (
      <div className="p-8 bg-green-50 border border-green-200 rounded-lg text-center">
        <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-4" />
        <p className="text-sm font-medium text-green-800">
          Aucun occupant en retard pour le mois en cours
        </p>
        <p className="text-xs text-green-600 mt-2">
          Tous les loyers du mois ont été payés
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-blue-900">
              {retardataires.length} occupant{retardataires.length > 1 ? 's' : ''} en retard
            </p>
            <p className="text-xs text-blue-700 mt-1">
              Cliquez sur "Relancer" pour envoyer un message WhatsApp individuel à chaque occupant
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">
            Liste des retardataires - {retardataires[0]?.mois || 'Mois en cours'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Occupant
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bien / Unité
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Loyer Mensuel
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Téléphone
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {retardataires.map((retardataire) => {
                const estRelance = relancesEnvoyees.has(retardataire.id);
                return (
                  <tr
                    key={retardataire.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {retardataire.nom}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">
                        {retardataire.bienNom}
                      </div>
                      <div className="text-xs text-gray-500">
                        {retardataire.uniteNom}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'XOF',
                      }).format(retardataire.loyerMensuel)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {retardataire.telephone || 'Non renseigné'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <button
                        onClick={() => handleRelancer(retardataire)}
                        disabled={!retardataire.telephone || estRelance}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          estRelance
                            ? 'bg-green-100 text-green-700 cursor-not-allowed'
                            : retardataire.telephone
                            ? 'bg-[#25D366] text-white hover:bg-[#20BA5A] shadow-sm'
                            : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                        }`}
                        title={
                          estRelance
                            ? 'Relance déjà envoyée'
                            : !retardataire.telephone
                            ? 'Aucun numéro de téléphone disponible'
                            : 'Envoyer un message WhatsApp'
                        }
                      >
                        {estRelance ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Relancé</span>
                          </>
                        ) : (
                          <>
                            <MessageCircle className="w-4 h-4" />
                            <span>Relancer</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

