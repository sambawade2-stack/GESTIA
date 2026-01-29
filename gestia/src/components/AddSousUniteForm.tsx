'use client';

import { useState, useEffect } from 'react';
import {
  Building2,
  Home,
  Square,
  Zap,
  User,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  FileText,
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { SousUnite, StatutUnite } from '@/lib/mockData';
import { createUnit } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface AddSousUniteFormProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AddSousUniteForm({ onClose, onSuccess }: AddSousUniteFormProps) {
  const [formData, setFormData] = useState({
    parentId: '',
    type: 'appartement' as 'appartement' | 'studio' | 'chambre' | 'magasin',
    nom: '',
    loyer: '',
    surface: '',
    compteurElectrique: '',
    dejaOccupe: false,
    occupantNom: '',
    telephone: '',
    email: '',
    dateEntree: '',
    statut: 'régulier' as StatutUnite,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [biensParents, setBiensParents] = useState<Array<{ id: string; nom: string; adresse: string }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  // Charger les propriétés depuis l'API
  useEffect(() => {
    async function fetchProperties() {
      try {
        const response = await fetch('/api/properties');
        if (response.ok) {
          const data = await response.json();
          // Afficher toutes les propriétés (pas seulement celles avec des unités)
          const parents = data.map((p: any) => ({ 
            id: p.id, 
            nom: p.nom,
            adresse: p.adresse 
          }));
          setBiensParents(parents);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des propriétés:', error);
      }
    }
    fetchProperties();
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

    if (!formData.parentId) {
      newErrors.parentId = 'Veuillez sélectionner un bien parent';
    }
    if (!formData.nom.trim()) {
      newErrors.nom = 'Le nom de l\'unité est requis';
    }
    if (!formData.loyer || parseFloat(formData.loyer) <= 0) {
      newErrors.loyer = 'Le loyer doit être supérieur à 0';
    }
    if (!formData.surface || parseFloat(formData.surface) <= 0) {
      newErrors.surface = 'La surface doit être supérieure à 0';
    }
    if (formData.dejaOccupe) {
      if (!formData.occupantNom.trim()) {
        newErrors.occupantNom = 'Le nom de l\'occupant est requis';
      }
      if (!formData.dateEntree) {
        newErrors.dateEntree = 'La date d\'entrée est requise';
      }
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
      formDataToSend.append('parentId', formData.parentId);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('nom', formData.nom);
      formDataToSend.append('loyer', formData.loyer);
      formDataToSend.append('surface', formData.surface);
      formDataToSend.append('compteurElectrique', formData.compteurElectrique);
      formDataToSend.append('dejaOccupe', formData.dejaOccupe.toString());
      
      if (formData.dejaOccupe) {
        formDataToSend.append('occupantNom', formData.occupantNom);
        formDataToSend.append('dateEntree', formData.dateEntree);
        formDataToSend.append('statut', formData.statut);
        formDataToSend.append('telephone', formData.telephone || '');
        formDataToSend.append('email', formData.email || '');
      }

      const result = await createUnit(formDataToSend);

      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          if (onSuccess) {
            onSuccess();
          }
          router.refresh();
          onClose();
        }, 1500);
      } else {
        setErrors({ submit: result.error || 'Erreur lors de la création de la sous-unité' });
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error('Erreur:', error);
      setErrors({ submit: 'Une erreur est survenue lors de la création de la sous-unité' });
      setIsSubmitting(false);
    }
  };

  const typeOptions = [
    { value: 'appartement', label: 'Appartement' },
    { value: 'studio', label: 'Studio' },
    { value: 'chambre', label: 'Chambre' },
    { value: 'magasin', label: 'Magasin' },
  ];

  const statutOptions: { value: StatutUnite; label: string; icon: React.ElementType }[] = [
    { value: 'régulier', label: 'Régulier', icon: CheckCircle },
    { value: 'en_retard', label: 'En Retard', icon: XCircle },
    { value: 'préavis', label: 'Préavis', icon: AlertCircle },
  ];

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-6">
      {/* Sélection du Parent */}
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          <Building2 className="w-4 h-4 text-[#0047AB]" />
          Bien parent
        </label>
        <select
          value={formData.parentId}
          onChange={(e) => handleChange('parentId', e.target.value)}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
            errors.parentId ? 'border-red-300' : 'border-gray-200'
          }`}
        >
          <option value="">Sélectionner un bien parent</option>
          {biensParents.map((bien) => (
            <option key={bien.id} value={bien.id}>
              {bien.nom} - {bien.adresse}
            </option>
          ))}
        </select>
        {errors.parentId && (
          <p className="mt-1 text-sm text-red-600">{errors.parentId}</p>
        )}
      </div>

      {/* Type d'unité */}
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
          <Home className="w-4 h-4 text-[#0047AB]" />
          Type d'unité
        </label>
        <div className="grid grid-cols-2 gap-2">
          {typeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleChange('type', option.value)}
              className={`
                px-4 py-3 rounded-lg border text-sm font-medium transition-all
                ${
                  formData.type === option.value
                    ? 'bg-[#0047AB] text-white border-[#0047AB] shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                }
              `}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Nom de l'unité */}
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          <FileText className="w-4 h-4 text-[#0047AB]" />
          Nom de l'unité
        </label>
        <input
          type="text"
          value={formData.nom}
          onChange={(e) => handleChange('nom', e.target.value)}
          placeholder="Ex: Appartement 2A, Studio 1B..."
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
            errors.nom ? 'border-red-300' : 'border-gray-200'
          }`}
        />
        {errors.nom && (
          <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
        )}
      </div>

      {/* Détails techniques */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900">Détails techniques</h3>
        
        {/* Loyer mensuel */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <XOFIcon size={16} className="text-[#0047AB]" />
            Loyer mensuel (FCFA)
          </label>
          <input
            type="number"
            value={formData.loyer}
            onChange={(e) => handleChange('loyer', e.target.value)}
            placeholder="0"
            min="0"
            step="0.01"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.loyer ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.loyer && (
            <p className="mt-1 text-sm text-red-600">{errors.loyer}</p>
          )}
        </div>

        {/* Surface */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Square className="w-4 h-4 text-[#0047AB]" />
            Surface (m²)
          </label>
          <input
            type="number"
            value={formData.surface}
            onChange={(e) => handleChange('surface', e.target.value)}
            placeholder="0"
            min="0"
            step="0.01"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.surface ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.surface && (
            <p className="mt-1 text-sm text-red-600">{errors.surface}</p>
          )}
        </div>

        {/* Numéro de compteur électrique */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Zap className="w-4 h-4 text-[#0047AB]" />
            Numéro de compteur électrique
          </label>
          <input
            type="text"
            value={formData.compteurElectrique}
            onChange={(e) => handleChange('compteurElectrique', e.target.value)}
            placeholder="Ex: 12345678901"
            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
          />
          <p className="mt-1 text-xs text-gray-500">
            Important pour les cantines et magasins
          </p>
        </div>
      </div>

      {/* Section Occupant */}
      <div className="space-y-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <User className="w-4 h-4 text-[#0047AB]" />
            Déjà occupé ?
          </label>
          <button
            type="button"
            onClick={() => handleChange('dejaOccupe', !formData.dejaOccupe)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              formData.dejaOccupe ? 'bg-[#0047AB]' : 'bg-gray-200'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                formData.dejaOccupe ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {formData.dejaOccupe && (
          <div className="space-y-4 pl-6 border-l-2 border-gray-200">
            {/* Nom de l'occupant */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                <User className="w-4 h-4 text-[#0047AB]" />
                Nom de l'occupant
              </label>
              <input
                type="text"
                value={formData.occupantNom}
                onChange={(e) => handleChange('occupantNom', e.target.value)}
                placeholder="Ex: Jean Dupont"
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
                  errors.occupantNom ? 'border-red-300' : 'border-gray-200'
                }`}
              />
              {errors.occupantNom && (
                <p className="mt-1 text-sm text-red-600">{errors.occupantNom}</p>
              )}
            </div>

            {/* Date d'entrée */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 text-[#0047AB]" />
                Date d'entrée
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

            {/* Statut */}
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                <CheckCircle className="w-4 h-4 text-[#0047AB]" />
                Statut
              </label>
              <div className="grid grid-cols-1 gap-2">
                {statutOptions.map((option) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleChange('statut', option.value)}
                      className={`
                        flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all
                        ${
                          formData.statut === option.value
                            ? 'bg-[#0047AB] text-white border-[#0047AB] shadow-sm'
                            : 'bg-white text-gray-700 border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                        }
                      `}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Message de succès */}
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-sm font-medium text-green-800">
            Sous-unité créée avec succès !
          </p>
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
              <span>Unité créée !</span>
            </>
          ) : (
            'Ajouter l\'unité'
          )}
        </button>
      </div>
    </form>
  );
}

