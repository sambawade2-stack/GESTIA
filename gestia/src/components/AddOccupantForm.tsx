'use client';

import { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Building2,
  Calendar,
  FileText,
  Save,
  XCircle,
  CheckCircle,
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { createTenant } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { generateOccupantPDFBlob } from '@/lib/pdfUtils';

interface AddOccupantFormProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AddOccupantForm({ onClose, onSuccess }: AddOccupantFormProps) {
  const [formData, setFormData] = useState({
    nom: '',
    email: '',
    telephone: '',
    cni: '',
    bienId: '',
    sousUniteId: '',
    dateEntree: new Date().toISOString().split('T')[0],
    loyer: '',
    caution: '',
    statut: 'actif' as 'actif' | 'en_retard',
    inclureFraisAgence: false,
    encaisserLoyer: false, // Nouveau: encaisser aussi le loyer du mois en cours
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [commissionRate, setCommissionRate] = useState(10); // Taux de commission par défaut
  const [createdTenantData, setCreatedTenantData] = useState<{
    id: string;
    nom: string;
    telephone: string;
    email: string;
    montantTotal: number;
    loyer: number;
    caution: number;
    propertyName: string;
    propertyAddress?: string;
    unite?: string;
    dateEntree: string;
  } | null>(null);
  const router = useRouter();
  const [biensDisponibles, setBiensDisponibles] = useState<Array<{ 
    id: string; 
    nom: string; 
    adresse: string;
    units: Array<{ 
      id: string; 
      type: string; 
      prix: number;
      tenant: any 
    }> 
  }>>([]);

  // Charger les propriétés et le taux de commission en parallèle (optimisation)
  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      try {
        // Charger les deux en parallèle pour améliorer les performances
        const [propertiesResponse, configResponse] = await Promise.all([
          fetch('/api/properties', {
            headers: {
              'Cache-Control': 'max-age=60', // Cache côté client pendant 60 secondes
            },
          }),
          fetch('/api/agency-config', {
            headers: {
              'Cache-Control': 'max-age=60', // Cache côté client pendant 60 secondes
            },
          }),
        ]);

        if (isMounted) {
          // Traiter les propriétés
          if (propertiesResponse.ok) {
            const data = await propertiesResponse.json();
            // Filtrer les propriétés avec des unités disponibles (vacantes)
            const disponibles = data.filter((p: any) => 
              p.units && p.units.some((u: any) => !u.tenant)
            );
            setBiensDisponibles(disponibles);
          }

          // Traiter le taux de commission
          if (configResponse.ok) {
            const data = await configResponse.json();
            setCommissionRate(data.commissionRate || 10);
          }
        }
      } catch (error) {
        console.error('Erreur lors du chargement des données:', error);
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Effacer l'erreur du champ modifié
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nom.trim()) {
      newErrors.nom = 'Le nom est requis';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'L\'email est requis';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Format d\'email invalide';
    }
    if (!formData.telephone.trim()) {
      newErrors.telephone = 'Le téléphone est requis';
    }
    // Validation CNI (optionnel mais doit être unique si fourni)
    if (formData.cni && formData.cni.trim() && formData.cni.trim().length < 5) {
      newErrors.cni = 'Le numéro CNI doit contenir au moins 5 caractères';
    }
    if (!formData.bienId) {
      newErrors.bienId = 'Veuillez sélectionner un bien';
    }
    if (!formData.dateEntree) {
      newErrors.dateEntree = 'La date d\'entrée est requise';
    }
    // La caution est maintenant obligatoire
    if (!formData.caution || parseFloat(formData.caution) <= 0) {
      newErrors.caution = 'La caution est requise et doit être supérieure à 0';
    }
    // Vérifier qu'une sous-unité est sélectionnée pour récupérer le loyer (si le bien a des sous-unités)
    const bienSelectionne = biensDisponibles.find((b) => b.id === formData.bienId);
    const aDesSousUnites = bienSelectionne && bienSelectionne.units.length > 0;
    if (!formData.sousUniteId && aDesSousUnites) {
      newErrors.sousUniteId = 'Veuillez sélectionner une sous-unité pour déterminer le loyer';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    setSuccess(false);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('nom', formData.nom);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('telephone', formData.telephone);
      if (formData.cni && formData.cni.trim()) {
        formDataToSend.append('cni', formData.cni.trim());
      }
      formDataToSend.append('bienId', formData.bienId);
      if (formData.sousUniteId) {
        formDataToSend.append('sousUniteId', formData.sousUniteId);
      }
      formDataToSend.append('dateEntree', formData.dateEntree);
      // Récupérer le loyer depuis la sous-unité sélectionnée
      const selectedUnit = sousUnitesDisponibles.find((u) => u.id === formData.sousUniteId);
      const loyerFromUnit = selectedUnit?.loyer || 0;
      formDataToSend.append('loyer', loyerFromUnit.toString());
      formDataToSend.append('caution', formData.caution);
      formDataToSend.append('statut', formData.statut);
      formDataToSend.append('inclureFraisAgence', formData.inclureFraisAgence ? 'true' : 'false');
      // Nouveau: paramètres pour paiement initial
      formDataToSend.append('encaisserLoyer', formData.encaisserLoyer ? 'true' : 'false');

      const result = await createTenant(formDataToSend);

      if (result.success) {
        setSuccess(true);
        setIsSubmitting(false); // Arrêter le loading immédiatement
        
        // Stocker les données pour le reçu WhatsApp
        const selectedUnit = sousUnitesDisponibles.find((u) => u.id === formData.sousUniteId);
        const loyerValue = selectedUnit?.loyer || 0;
        const cautionValue = parseFloat(formData.caution) || 0;
        const montantTotal = formData.inclureFraisAgence 
          ? loyerValue + (loyerValue * (commissionRate / 100)) + cautionValue
          : loyerValue + cautionValue;
        
        // Récupérer le nom de la propriété
        const propertyName = bienSelectionne?.nom || 'Bien non spécifié';
        const propertyAddress = bienSelectionne?.adresse || '';
        const selectedUnitName = selectedUnit?.nom || '';
        
        setCreatedTenantData({
          id: (result as any).tenantId || '',
          nom: formData.nom,
          telephone: formData.telephone,
          email: formData.email,
          montantTotal: montantTotal,
          loyer: loyerValue,
          caution: cautionValue,
          propertyName: propertyName,
          propertyAddress: propertyAddress,
          unite: selectedUnitName,
          dateEntree: formData.dateEntree,
        });
        
        // Rafraîchir immédiatement les données après la création
        if (onSuccess) {
          onSuccess(); // Ne pas await, laisser exécuter immédiatement
        }
        
        // Fermer la modale après 3 secondes (réduit de 5 à 3 secondes)
        setTimeout(() => {
          onClose();
        }, 3000); // Délai pour permettre l'envoi WhatsApp tout en rafraîchissant rapidement
      } else {
        setErrors({ submit: result.error || 'Erreur lors de la création de l\'occupant' });
        setIsSubmitting(false);
      }
    } catch (error: any) {
      console.error('Erreur:', error);
      const errorMessage = error?.message || 'Une erreur est survenue lors de la création de l\'occupant';
      setErrors({ submit: errorMessage });
      setIsSubmitting(false);
    }
  };

  // Obtenir les sous-unités disponibles pour le bien sélectionné
  const bienSelectionne = biensDisponibles.find((b) => b.id === formData.bienId);
  const sousUnitesDisponibles = bienSelectionne
    ? bienSelectionne.units.filter((u) => !u.tenant).map((u) => ({
        id: u.id,
        nom: u.type,
        type: u.type.toLowerCase() as 'appartement' | 'studio' | 'chambre',
        loyer: u.prix,
        statut: 'vacant' as const,
      }))
    : [];
  const aDesSousUnites = bienSelectionne && bienSelectionne.units.length > 0;

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-6">
      {/* Informations personnelles */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4">
          Informations personnelles
        </h3>
        
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <User className="w-4 h-4 text-[#0047AB]" />
            Nom complet *
          </label>
          <input
            type="text"
            value={formData.nom}
            onChange={(e) => handleChange('nom', e.target.value)}
            placeholder="Ex: Jean Dupont"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.nom ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.nom && (
            <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Mail className="w-4 h-4 text-[#0047AB]" />
              Email *
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="exemple@email.com"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
                errors.email ? 'border-red-300' : 'border-gray-200'
              }`}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Phone className="w-4 h-4 text-[#0047AB]" />
              Téléphone *
            </label>
            <input
              type="tel"
              value={formData.telephone}
              onChange={(e) => handleChange('telephone', e.target.value)}
              placeholder="+33 6 12 34 56 78"
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
                errors.telephone ? 'border-red-300' : 'border-gray-200'
              }`}
            />
            {errors.telephone && (
              <p className="mt-1 text-sm text-red-600">{errors.telephone}</p>
            )}
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <FileText className="w-4 h-4 text-[#0047AB]" />
            Numéro CNI (optionnel)
          </label>
          <input
            type="text"
            value={formData.cni}
            onChange={(e) => handleChange('cni', e.target.value)}
            placeholder="Ex: 1 23 456 78 90 123 45"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.cni ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.cni && (
            <p className="mt-1 text-sm text-red-600">{errors.cni}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            Numéro de Carte Nationale d'Identité (doit être unique)
          </p>
        </div>
      </div>

      {/* Informations du bien */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4">
          Informations du bien
        </h3>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Building2 className="w-4 h-4 text-[#0047AB]" />
            Bien *
          </label>
          <select
            value={formData.bienId}
            onChange={(e) => {
              handleChange('bienId', e.target.value);
              handleChange('sousUniteId', ''); // Réinitialiser la sous-unité
            }}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.bienId ? 'border-red-300' : 'border-gray-200'
            }`}
          >
            <option value="">Sélectionner un bien</option>
            {biensDisponibles.map((bien) => (
              <option key={bien.id} value={bien.id}>
                {bien.nom}
              </option>
            ))}
          </select>
          {errors.bienId && (
            <p className="mt-1 text-sm text-red-600">{errors.bienId}</p>
          )}
        </div>

        {/* Sélection de sous-unité si le bien en a */}
        {aDesSousUnites && (
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Building2 className="w-4 h-4 text-[#0047AB]" />
              Sous-unité *
            </label>
            <select
              value={formData.sousUniteId}
              onChange={(e) => handleChange('sousUniteId', e.target.value)}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
                errors.sousUniteId ? 'border-red-300' : 'border-gray-200'
              }`}
              required
            >
              <option value="">Sélectionner une sous-unité</option>
              {sousUnitesDisponibles.map((unite) => (
                <option key={unite.id} value={unite.id}>
                  {unite.nom} - {unite.loyer.toLocaleString('fr-FR')} FCFA/mois
                </option>
              ))}
            </select>
            {errors.sousUniteId && (
              <p className="mt-1 text-sm text-red-600">{errors.sousUniteId}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Sélectionnez une sous-unité pour déterminer automatiquement le loyer mensuel
            </p>
          </div>
        )}

      </div>

      {/* Conditions du Bail */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4">
          Conditions du Bail
        </h3>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Calendar className="w-4 h-4 text-[#0047AB]" />
            Date de début du bail *
          </label>
          <input
            type="date"
            value={formData.dateEntree}
            onChange={(e) => handleChange('dateEntree', e.target.value)}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.dateEntree ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.dateEntree && (
            <p className="mt-1 text-sm text-red-600">{errors.dateEntree}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <XOFIcon size={16} className="text-[#0047AB]" />
              Loyer Mensuel (FCFA)
            </label>
            <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-700">
              {(() => {
                const selectedUnit = sousUnitesDisponibles.find((u) => u.id === formData.sousUniteId);
                const loyerDisplay = selectedUnit?.loyer || 0;
                return loyerDisplay > 0 
                  ? `${loyerDisplay.toLocaleString('fr-FR')} FCFA`
                  : 'Sélectionnez une sous-unité';
              })()}
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Le loyer est automatiquement récupéré depuis la sous-unité sélectionnée
            </p>
            {errors.sousUniteId && (
              <p className="mt-1 text-sm text-red-600">{errors.sousUniteId}</p>
            )}
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <XOFIcon size={16} className="text-[#0047AB]" />
              Caution (FCFA) *
            </label>
            <input
              type="number"
              value={formData.caution}
              onChange={(e) => handleChange('caution', e.target.value)}
              placeholder="0"
              min="0"
              step="0.01"
              required
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
                errors.caution ? 'border-red-300' : 'border-gray-200'
              }`}
            />
            {errors.caution && (
              <p className="mt-1 text-sm text-red-600">{errors.caution}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              Montant de la caution versée par l'occupant (obligatoire)
            </p>
          </div>
        </div>

        <div className="pt-2 pb-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.inclureFraisAgence}
              onChange={(e) => handleChange('inclureFraisAgence', e.target.checked.toString())}
              className="w-4 h-4 text-[#0047AB] border-gray-300 rounded focus:ring-[#0047AB] focus:ring-2"
            />
            <span className="text-sm font-medium text-gray-700">
              Inclure frais d'agence ?
            </span>
          </label>
          <p className="mt-1 ml-7 text-xs text-gray-500">
            Si coché, le premier versement inclura automatiquement les honoraires de l'agence ({commissionRate}%)
          </p>
        </div>

        {/* Paiement Initial */}
        <div className="pt-4 border-t border-gray-200">
          <h4 className="text-sm font-semibold text-gray-900 mb-3">💰 Paiement Initial</h4>

          <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-xs text-gray-600 mb-3">À l'entrée, l'occupant doit verser :</p>

            <div className="space-y-2">
              <div className="flex justify-between items-center p-2 bg-white rounded border border-gray-200">
                <span className="text-sm font-medium text-gray-700">Caution (dépôt de garantie)</span>
                <span className="text-sm font-semibold text-[#0047AB]">
                  {parseFloat(formData.caution) > 0 ? parseFloat(formData.caution).toLocaleString('fr-FR') : '0'} FCFA
                </span>
              </div>

              {formData.encaisserLoyer && (
                <div className="flex justify-between items-center p-2 bg-white rounded border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">Loyer (mois courant)</span>
                  <span className="text-sm font-semibold text-[#0047AB]">
                    {(() => {
                      const selectedUnit = sousUnitesDisponibles.find((u) => u.id === formData.sousUniteId);
                      return selectedUnit ? selectedUnit.loyer.toLocaleString('fr-FR') : '0';
                    })()} FCFA
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-blue-200 flex justify-between items-center">
              <span className="text-sm font-bold text-gray-900">Montant Total</span>
              <span className="text-lg font-bold text-[#0047AB]">
                {(() => {
                  const caution = parseFloat(formData.caution) || 0;
                  const loyer = formData.encaisserLoyer
                    ? (sousUnitesDisponibles.find((u) => u.id === formData.sousUniteId)?.loyer || 0)
                    : 0;
                  const total = caution + loyer;
                  return total.toLocaleString('fr-FR');
                })()} FCFA
              </span>
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors">
            <input
              type="checkbox"
              checked={formData.encaisserLoyer}
              onChange={(e) => handleChange('encaisserLoyer', e.target.checked.toString())}
              className="w-4 h-4 text-[#0047AB] border-gray-300 rounded focus:ring-[#0047AB] focus:ring-2"
              disabled={!formData.sousUniteId}
            />
            <span className="text-sm font-medium text-gray-700">
              Encaisser aussi le loyer du mois en cours ?
            </span>
          </label>
          <p className="mt-2 text-xs text-gray-500">
            ✓ Cochez pour encaisser immédiatement la caution ET le loyer du mois en cours<br/>
            ✓ Sinon, seule la caution sera encaissée (loyer due le mois prochain)
          </p>
        </div>
      </div>

      {/* Statut */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <FileText className="w-4 h-4 text-[#0047AB]" />
            Statut
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleChange('statut', 'actif')}
              className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all ${
                formData.statut === 'actif'
                  ? 'bg-green-50 border-green-500 text-green-700 shadow-sm'
                  : 'bg-white border-gray-200 text-gray-700 hover:border-green-300'
              }`}
            >
              Actif
            </button>
            <button
              type="button"
              onClick={() => handleChange('statut', 'en_retard')}
              className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all ${
                formData.statut === 'en_retard'
                  ? 'bg-red-50 border-red-500 text-red-700 shadow-sm'
                  : 'bg-white border-gray-200 text-gray-700 hover:border-red-300'
              }`}
            >
              En Retard
            </button>
          </div>
        </div>
      </div>

      {/* Message de succès */}
      {success && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-sm font-medium text-green-800">
              Occupant créé avec succès !
            </p>
          </div>
          
          {/* Bouton WhatsApp */}
          {createdTenantData && (
            <button
              type="button"
              onClick={async () => {
                try {
                  // Récupérer le nom de l'agence
                  let agencyName = 'GESTIA';
                  try {
                    const configResponse = await fetch('/api/agency-config');
                    if (configResponse.ok) {
                      const configData = await configResponse.json();
                      agencyName = configData.agencyName || 'GESTIA';
                    }
                  } catch (error) {
                    console.error('Erreur lors de la récupération du nom de l\'agence:', error);
                  }

                  // Générer le PDF en blob
                  const pdfBlob = await generateOccupantPDFBlob({
                    nom: createdTenantData.nom,
                    loyer: createdTenantData.loyer,
                    unite: createdTenantData.unite,
                    dateEntree: createdTenantData.dateEntree,
                    bien: createdTenantData.propertyName,
                    adresse: createdTenantData.propertyAddress,
                    telephone: createdTenantData.telephone,
                    email: createdTenantData.email,
                    montantCaution: createdTenantData.caution,
                    agencyName: agencyName,
                  });

                  const totalRecu = createdTenantData.loyer + createdTenantData.caution;
                  
                  // Construire le message avec formatage WhatsApp
                  let message = `*${agencyName} - Confirmation d'installation*\n\n`;
                  message += `Bonjour *${createdTenantData.nom}*,\n`;
                  message += `Votre bail pour l'unité *${createdTenantData.propertyName}* a été validé.\n\n`;
                  message += `*Détails financiers :*\n`;
                  
                  if (createdTenantData.caution > 0) {
                    message += `- Caution : ${createdTenantData.caution.toLocaleString('fr-FR')} FCFA\n`;
                  }
                  if (createdTenantData.loyer > 0) {
                    message += `- Loyer : ${createdTenantData.loyer.toLocaleString('fr-FR')} FCFA\n`;
                  }
                  
                  message += `*Total reçu : ${totalRecu.toLocaleString('fr-FR')} FCFA*\n\n`;
                  message += `📄 Votre contrat de bail est joint à ce message.\n\n`;
                  message += `Merci de votre confiance !`;

                  // Nettoyer le numéro de téléphone (garder uniquement les chiffres)
                  const phoneNumber = createdTenantData.telephone.replace(/\D/g, '');

                  // Créer un fichier à partir du blob
                  const fileName = `Contrat_Bail_${createdTenantData.nom.replace(/\s+/g, '_')}.pdf`;
                  const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

                  // Essayer d'utiliser l'API Web Share si disponible (fonctionne sur mobile)
                  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                      await navigator.share({
                        files: [file],
                        title: `Contrat de bail - ${createdTenantData.nom}`,
                        text: message,
                      });
                      return; // Succès, on sort
                    } catch (shareError: any) {
                      // Si l'utilisateur annule ou si ça échoue, on continue avec la méthode alternative
                      if (shareError.name !== 'AbortError') {
                        console.error('Erreur lors du partage:', shareError);
                      }
                    }
                  }

                  // Méthode alternative : télécharger le PDF et ouvrir WhatsApp
                  // Télécharger le PDF
                  const url = URL.createObjectURL(pdfBlob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = fileName;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);

                  // Ouvrir WhatsApp avec le message (l'utilisateur devra joindre le PDF manuellement)
                  const encodedMessage = encodeURIComponent(message);
                  window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');
                } catch (error) {
                  console.error('Erreur lors de la génération ou du partage du PDF:', error);
                  alert('Erreur lors de la génération du PDF. Veuillez réessayer.');
                }
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#25D366] text-white font-medium hover:bg-[#20BA5A] transition-colors shadow-sm"
            >
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
              </svg>
              <span>Envoyer reçu WhatsApp</span>
            </button>
          )}
        </div>
      )}

      {/* Message d'erreur */}
      {errors.submit && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
          <XCircle className="w-5 h-5 text-red-600" />
          <p className="text-sm font-medium text-red-800">{errors.submit}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting || success}
          className="flex-1 px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Création...</span>
            </>
          ) : success ? (
            <>
              <CheckCircle className="w-4 h-4" />
              <span>Occupant créé !</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Enregistrer l'occupant</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

