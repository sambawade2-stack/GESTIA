'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createPayment } from '@/lib/actions';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface Unit {
  id: string;
  type: string;
  loyer: number;
  parentProperty: {
    id: string;
    nom: string;
  };
  tenant: {
    id: string;
    nom: string;
  } | null;
}

interface PaymentFormProps {
  onSuccess?: () => void;
}


export default function PaymentForm({ onSuccess }: PaymentFormProps) {
  const router = useRouter();
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  // Charger les unités depuis l'API
  useEffect(() => {
    async function fetchUnits() {
      try {
        const response = await fetch('/api/units');
        if (!response.ok) {
          throw new Error('Erreur lors du chargement des unités');
        }
        const data = await response.json();
        setUnits(data);
      } catch (err) {
        setError('Impossible de charger les unités');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchUnits();
  }, []);


  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-[#0047AB]" />
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const formData = new FormData(e.currentTarget);

    // Validation
    const unitId = formData.get('unitId') as string;
    const montantVerseStr = formData.get('montantVerse') as string;
    const montantVerse = parseFloat(montantVerseStr);
    const type = formData.get('type') as string;

    if (!unitId) {
      setError('Veuillez sélectionner une unité');
      return;
    }

    if (isNaN(montantVerse) || montantVerse <= 0) {
      setError('Le montant doit être un nombre positif');
      return;
    }

    if (!type || (type !== 'LOYER' && type !== 'CAUTION')) {
      setError('Veuillez sélectionner un type de paiement valide');
      return;
    }

    // Utiliser startTransition pour appeler la Server Action
    startTransition(async () => {
      try {
        await createPayment(formData);

        // Si on arrive ici, c'est que tout s'est bien passé
        setSuccess(true);
        formRef.current?.reset();
        
        // Rafraîchir toutes les pages pour synchroniser les données
        router.refresh();
        
        // Rafraîchir la page pour afficher le nouveau paiement
        router.refresh();
        
        // Appeler le callback si fourni (fermera la modale)
        setTimeout(() => {
          if (onSuccess) {
            onSuccess();
          }
        }, 1500);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Une erreur est survenue lors de l\'enregistrement';
        setError(errorMessage);
        console.error('Erreur lors de l\'enregistrement du paiement:', err);
      }
    });
  }

  return (
    <form 
      ref={formRef} 
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {/* Message de succès */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <p className="text-sm text-green-800">Paiement enregistré avec succès !</p>
        </div>
      )}

      {/* Message d'erreur */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Sélection de l'unité */}
      <div>
        <label htmlFor="unitId" className="block text-sm font-medium text-gray-700 mb-2">
          Unité <span className="text-red-500">*</span>
        </label>
        <select
          id="unitId"
          name="unitId"
          required
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
        >
          <option value="">Sélectionner une unité</option>
          {units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.parentProperty.nom} - {unit.type} ({unit.loyer?.toLocaleString('fr-FR') || '0'} FCFA/mois)
              {unit.tenant ? ` - ${unit.tenant.nom}` : ' - Vacant'}
            </option>
          ))}
        </select>
      </div>

      {/* Montant versé */}
      <div>
        <label htmlFor="montantVerse" className="block text-sm font-medium text-gray-700 mb-2">
          Montant versé (FCFA) <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          id="montantVerse"
          name="montantVerse"
          required
          min="0"
          step="0.01"
          placeholder="0.00"
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
        />
      </div>

      {/* Type de paiement */}
      <div>
        <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-2">
          Type de paiement <span className="text-red-500">*</span>
        </label>
        <select
          id="type"
          name="type"
          required
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
        >
          <option value="">Sélectionner un type</option>
          <option value="LOYER">Loyer</option>
          <option value="CAUTION">Caution</option>
        </select>
      </div>

      {/* Mode de paiement */}
      <div>
        <label htmlFor="modePaiement" className="block text-sm font-medium text-gray-700 mb-2">
          Mode de paiement
        </label>
        <select
          id="modePaiement"
          name="modePaiement"
          defaultValue="ESPECES"
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
        >
          <option value="ESPECES">Espèces</option>
          <option value="VIREMENT">Virement</option>
          <option value="MOBILE_MONEY">Mobile Money</option>
          <option value="CHEQUE">Chèque</option>
        </select>
      </div>

      {/* Note */}
      <div>
        <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-2">
          Note (optionnel)
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          placeholder="Ajouter une note ou référence..."
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all resize-none"
        />
      </div>

      {/* Bouton de soumission */}
      <button
        type="submit"
        disabled={isPending}
        className="w-full px-6 py-3 bg-[#0047AB] text-white font-semibold rounded-lg hover:bg-[#003d99] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {isPending ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Enregistrement en cours...</span>
          </>
        ) : (
          <span>Enregistrer le paiement</span>
        )}
      </button>
    </form>
  );
}

