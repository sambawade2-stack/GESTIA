'use client';

import { useState } from 'react';
import {
  Building2,
  MapPin,
  Save,
  XCircle,
  CheckCircle,
  Home,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { createProperty } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface AddPropertyFormProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AddPropertyForm({ onClose, onSuccess }: AddPropertyFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    nom: '',
    adresse: '',
    ownerName: '',
    ownerPhone: '',
    type: '' as '' | 'MAISON' | 'IMMEUBLE' | 'MAGASIN' | 'CANTINE',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (field: string, value: string) => {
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
      newErrors.nom = 'Le nom du bien est requis';
    }

    if (!formData.adresse.trim()) {
      newErrors.adresse = 'L\'adresse est requise';
    }

    if (!formData.ownerName.trim()) {
      newErrors.ownerName = 'Le nom du propriétaire est requis';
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
      formDataToSend.append('name', formData.nom);
      formDataToSend.append('address', formData.adresse);
      formDataToSend.append('ownerName', formData.ownerName);
      if (formData.ownerPhone) {
        formDataToSend.append('ownerPhone', formData.ownerPhone);
      }
      if (formData.type) {
        formDataToSend.append('type', formData.type);
      }

      const result = await createProperty(formDataToSend);

      // Note: redirect() dans la Server Action interrompt l'exécution
      // Si on arrive ici, c'est qu'il y a eu une erreur
      if (result && result.error) {
        setErrors({ submit: result.error });
        setIsSubmitting(false);
      } else {
        // Si pas d'erreur, la redirection a dû fonctionner
        // Mais au cas où, on ferme le formulaire
        setSuccess(true);
        setTimeout(() => {
          if (onSuccess) {
            onSuccess();
          }
          router.refresh();
          onClose();
        }, 500);
      }
    } catch (error) {
      console.error('Erreur:', error);
      setErrors({ submit: 'Une erreur est survenue lors de la création du bien' });
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-6">
      {/* Informations du bien */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4">
          Informations du bien
        </h3>
        
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Building2 className="w-4 h-4 text-[#0047AB]" />
            Nom du bien *
          </label>
          <input
            type="text"
            value={formData.nom}
            onChange={(e) => handleChange('nom', e.target.value)}
            placeholder="Ex: Résidence Horizon"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.nom ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.nom && (
            <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
          )}
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-[#0047AB]" />
            Adresse *
          </label>
          <input
            type="text"
            value={formData.adresse}
            onChange={(e) => handleChange('adresse', e.target.value)}
            placeholder="Ex: 123 Rue de la Paix, Dakar"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.adresse ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.adresse && (
            <p className="mt-1 text-sm text-red-600">{errors.adresse}</p>
          )}
        </div>

        {/* Section Mandat - Informations du Propriétaire */}
        <div className="space-y-4 border-l-4 border-blue-500 pl-4 bg-blue-50/30 p-4 rounded">
          <h3 className="font-semibold text-blue-700">Informations du Propriétaire (Mandant)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Nom Complet du Propriétaire *</label>
              <input 
                type="text" 
                value={formData.ownerName}
                onChange={(e) => handleChange('ownerName', e.target.value)}
                required 
                placeholder="Ex: M. Jean Diop"
                className={`mt-1 block w-full rounded-md border p-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 outline-none transition-all ${
                  errors.ownerName ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.ownerName && (
                <p className="mt-1 text-sm text-red-600">{errors.ownerName}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Téléphone du Propriétaire</label>
              <input 
                type="text" 
                value={formData.ownerPhone}
                onChange={(e) => handleChange('ownerPhone', e.target.value)}
                placeholder="Ex: +221 ..."
                className="mt-1 block w-full rounded-md border border-gray-300 p-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
            <Building2 className="w-4 h-4 text-[#0047AB]" />
            Type de bien (optionnel)
          </label>
          <p className="text-xs text-gray-500 mb-2">
            Sélectionnez le type si ce bien correspond à une Maison, Immeuble, Magasin ou Cantine
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleChange('type', formData.type === 'MAISON' ? '' : 'MAISON')}
              className={`
                flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all
                ${
                  formData.type === 'MAISON'
                    ? 'bg-[#0047AB] text-white border-[#0047AB] shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                }
              `}
            >
              <Home className="w-4 h-4" />
              <span>Maison</span>
            </button>
            <button
              type="button"
              onClick={() => handleChange('type', formData.type === 'IMMEUBLE' ? '' : 'IMMEUBLE')}
              className={`
                flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all
                ${
                  formData.type === 'IMMEUBLE'
                    ? 'bg-[#0047AB] text-white border-[#0047AB] shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                }
              `}
            >
              <Building2 className="w-4 h-4" />
              <span>Immeuble</span>
            </button>
            <button
              type="button"
              onClick={() => handleChange('type', formData.type === 'MAGASIN' ? '' : 'MAGASIN')}
              className={`
                flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all
                ${
                  formData.type === 'MAGASIN'
                    ? 'bg-[#0047AB] text-white border-[#0047AB] shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                }
              `}
            >
              <Store className="w-4 h-4" />
              <span>Magasin</span>
            </button>
            <button
              type="button"
              onClick={() => handleChange('type', formData.type === 'CANTINE' ? '' : 'CANTINE')}
              className={`
                flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all
                ${
                  formData.type === 'CANTINE'
                    ? 'bg-[#0047AB] text-white border-[#0047AB] shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                }
              `}
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Cantine</span>
            </button>
          </div>
        </div>
      </div>

      {/* Message de succès */}
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-sm font-medium text-green-800">
            Bien créé avec succès !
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
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Créer le bien</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

