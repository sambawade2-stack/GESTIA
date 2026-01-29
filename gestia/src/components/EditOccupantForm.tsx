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
  CheckCircle,
  XCircle,
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { useState as useStateHook } from 'react';
import { updateTenant } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface Occupant {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  cni?: string;
  bien: string;
  bienId: string;
  dateEntree: string;
  loyer: number;
  statut: 'actif' | 'en_retard' | 'préavis' | 'vacant';
  adresse: string;
  typeBien: 'maison' | 'magasin' | 'cantine' | 'appartement';
  montantCaution?: number;
}

interface EditOccupantFormProps {
  occupant: Occupant;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function EditOccupantForm({ occupant, onClose, onSuccess }: EditOccupantFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    nom: occupant.nom,
    email: occupant.email,
    telephone: occupant.telephone,
    cni: occupant.cni || '',
    bienId: occupant.bienId,
    dateEntree: occupant.dateEntree,
    loyer: occupant.loyer.toString(),
    statut: occupant.statut,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [biensDisponibles, setBiensDisponibles] = useStateHook<Array<{ id: string; nom: string; adresse: string }>>([]);

  // Charger les propriétés depuis l'API
  useEffect(() => {
    async function fetchProperties() {
      try {
        const response = await fetch('/api/properties');
        if (response.ok) {
          const data = await response.json();
          const biens = data.map((p: any) => ({ id: p.id, nom: p.nom, adresse: p.adresse }));
          setBiensDisponibles(biens);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des propriétés:', error);
      }
    }
    fetchProperties();
  }, []);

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
    if (!formData.loyer || parseFloat(formData.loyer) <= 0) {
      newErrors.loyer = 'Le loyer doit être supérieur à 0';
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
      formDataToSend.append('tenantId', occupant.id);
      formDataToSend.append('nom', formData.nom);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('telephone', formData.telephone);
      if (formData.cni && formData.cni.trim()) {
        formDataToSend.append('cni', formData.cni.trim());
      } else {
        formDataToSend.append('cni', '');
      }
      formDataToSend.append('status', formData.statut);

      const result = await updateTenant(formDataToSend);

      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          if (onSuccess) {
            onSuccess();
          }
          router.refresh();
          onClose();
        }, 500);
      } else {
        setErrors({ submit: result.error || 'Erreur lors de la modification de l\'occupant' });
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error('Erreur:', error);
      setErrors({ submit: 'Une erreur est survenue lors de la modification de l\'occupant' });
      setIsSubmitting(false);
    }
  };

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
            onChange={(e) => handleChange('bienId', e.target.value)}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.bienId ? 'border-red-300' : 'border-gray-200'
            }`}
          >
            <option value="">Sélectionner un bien</option>
            {biensDisponibles.map((bien) => (
              <option key={bien.id} value={bien.id}>
                {bien.nom} - {bien.adresse}
              </option>
            ))}
          </select>
          {errors.bienId && (
            <p className="mt-1 text-sm text-red-600">{errors.bienId}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 text-[#0047AB]" />
              Date d'entrée *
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

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <XOFIcon size={16} className="text-[#0047AB]" />
              Loyer mensuel (FCFA) *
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
        </div>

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
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-sm font-medium text-green-800">
            Occupant modifié avec succès !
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
          className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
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
              <span>Enregistrement...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Enregistrer les modifications</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

