'use client';

import { useState, useEffect, useRef } from 'react';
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
import { updateProperty } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface EditPropertyFormProps {
  property: {
    id: string;
    nom: string;
    adresse: string;
    ownerName?: string;
    ownerPhone?: string;
    units: Array<{
      type: string;
    }>;
  };
  onClose: () => void;
  onSuccess?: () => void;
}

export default function EditPropertyForm({ property, onClose, onSuccess }: EditPropertyFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    nom: (property as any).nom || (property as any).name || '',
    adresse: (property as any).adresse || (property as any).address || '',
    ownerName: property.ownerName || '',
    ownerPhone: property.ownerPhone || '',
    imageUrl: (property as any).imageUrl || '',
    imageFile: null as File | null,
    type: property.units.length > 0 ? property.units[0].type : '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Vérifier le type de fichier
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        setErrors({ image: 'Type de fichier non autorisé. Formats acceptés: JPEG, PNG, WebP, GIF' });
        return;
      }

      // Vérifier la taille (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        setErrors({ image: 'Le fichier est trop volumineux. Taille maximale: 5MB' });
        return;
      }

      // Nettoyer l'ancienne URL blob si elle existe
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }

      // Créer une nouvelle URL blob pour l'aperçu
      const objectUrl = URL.createObjectURL(file);
      previewUrlRef.current = objectUrl;
      setPreviewUrl(objectUrl);

      setFormData((prev) => ({ ...prev, imageFile: file, imageUrl: '' }));
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.image;
        return newErrors;
      });
    }
  };

  // Nettoyer l'URL blob quand le composant se démonte
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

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
      let imageUrl = formData.imageUrl;

      // Si un fichier est sélectionné, l'uploader d'abord
      if (formData.imageFile) {
        const uploadFormData = new FormData();
        uploadFormData.append('file', formData.imageFile);

        const uploadResponse = await fetch('/api/upload/image', {
          method: 'POST',
          body: uploadFormData,
        });

        if (!uploadResponse.ok) {
          const uploadError = await uploadResponse.json();
          setErrors({ submit: uploadError.error || 'Erreur lors de l\'upload de l\'image' });
          setIsSubmitting(false);
          return;
        }

        const uploadResult = await uploadResponse.json();
        imageUrl = uploadResult.imageUrl;
      }

      const formDataToSend = new FormData();
      formDataToSend.append('id', property.id);
      formDataToSend.append('nom', formData.nom);
      formDataToSend.append('adresse', formData.adresse);
      formDataToSend.append('ownerName', formData.ownerName);
      if (formData.ownerPhone) {
        formDataToSend.append('ownerPhone', formData.ownerPhone);
      }
      if (formData.type) {
        formDataToSend.append('type', formData.type);
      }
      if (imageUrl) {
        formDataToSend.append('imageUrl', imageUrl);
      }

      const result = await updateProperty(formDataToSend);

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
        setErrors({ submit: result.error || 'Erreur lors de la modification du bien' });
        setIsSubmitting(false);
      }
    } catch (error) {
      console.error('Erreur:', error);
      setErrors({ submit: 'Une erreur est survenue lors de la modification du bien' });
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
            placeholder="Ex: 123 Rue de la Paix"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.adresse ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.adresse && (
            <p className="mt-1 text-sm text-red-600">{errors.adresse}</p>
          )}
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-[#0047AB]" />
            Adresse complète *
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

        {/* Champ Upload d'image */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Building2 className="w-4 h-4 text-[#0047AB]" />
            Photo du bien
          </label>
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.image ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.image && (
            <p className="mt-1 text-sm text-red-600">{errors.image}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            Formats acceptés: JPEG, PNG, WebP, GIF. Taille maximale: 5MB
          </p>
          {/* Aperçu dynamique */}
          {formData.imageFile && previewUrl && (
            <div className="mt-2 w-full h-40 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
              <img 
                src={previewUrl} 
                alt="Aperçu du bien" 
                className="object-cover h-full w-full"
                onError={(e) => {
                  console.error('Erreur de chargement de l\'image:', e);
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const parent = target.parentElement;
                  if (parent) {
                    parent.innerHTML = '<div class="text-gray-400 text-sm text-center p-4"><p>Erreur de chargement de l\'image</p></div>';
                  }
                }}
              />
            </div>
          )}
          {formData.imageUrl && !formData.imageFile && (
            <div className="mt-2 w-full h-40 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
              <img 
                src={formData.imageUrl} 
                alt="Aperçu du bien" 
                className="object-cover h-full w-full"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder-house.png';
                }}
              />
            </div>
          )}
          {!formData.imageFile && !formData.imageUrl && (
            <div className="mt-2 w-full h-40 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
              <div className="text-gray-400 text-sm text-center p-4">
                <Building2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>Aperçu de l'image</p>
                <p className="text-xs mt-1">Sélectionnez une image pour voir l'aperçu</p>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
            <Building2 className="w-4 h-4 text-[#0047AB]" />
            Type de bien (optionnel)
          </label>
          <p className="text-xs text-gray-500 mb-2">
            Modifier le type du bien si nécessaire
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
            Bien modifié avec succès !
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
              <span>Modification...</span>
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

