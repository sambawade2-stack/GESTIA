'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  User,
  CreditCard,
  Calendar,
  FileText,
  CheckCircle,
  XCircle,
  TrendingDown,
  Shield,
  AlertCircle,
  Printer,
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { Facture, Occupant } from '@/lib/mockData';
import { useRouter } from 'next/navigation';
import { createPayment } from '@/lib/actions';

interface PrefillData {
  occupantNom: string;
  montant: number;
  bienId: string;
  sousUniteId?: string;
}

interface EnregistrerPaiementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  prefillData?: PrefillData;
}

interface OccupantOption {
  id: string;
  label: string;
  factureId: string;
  montantDu: number;
  bienId: string;
  sousUniteId?: string;
  occupantNom: string;
  unitId?: string; // ID de l'unité pour l'enregistrement
  tenantId?: string; // ID du tenant pour l'enregistrement
}

export default function EnregistrerPaiementModal({
  isOpen,
  onClose,
  onSuccess,
  prefillData,
}: EnregistrerPaiementModalProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOccupant, setSelectedOccupant] = useState<OccupantOption | null>(null);
  const [isCaution, setIsCaution] = useState(false);
  const [montantRecu, setMontantRecu] = useState('');
  const [modePaiement, setModePaiement] = useState('especes');
  const [datePaiement, setDatePaiement] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imprimerReçu, setImprimerReçu] = useState(false);
  const [occupantOptions, setOccupantOptions] = useState<OccupantOption[]>([]);
  const [cautions, setCautions] = useState<Record<string, { versee: boolean; montant: number; date?: string }>>({});

  const searchRef = useRef<HTMLInputElement>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchOccupants() {
      try {
        const response = await fetch('/api/occupants/stats');
        if (response.ok) {
          const data = await response.json();
          const options = data.occupants.map((occupant: any) => ({
            id: occupant.id,
            label: `${occupant.nom} - ${occupant.bienNom || 'N/A'}`,
            factureId: '',
            montantDu: occupant.loyer || 0,
            bienId: occupant.bienId || '',
            sousUniteId: occupant.sousUniteId,
            occupantNom: occupant.nom,
            unitId: occupant.sousUniteId, // Ajouter unitId pour l'enregistrement
            tenantId: occupant.id, // Ajouter tenantId pour l'enregistrement
          }));
          setOccupantOptions(options);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des occupants:', error);
      }
    }
    fetchOccupants();
  }, []);

  // Filtrer les suggestions
  const filteredSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return occupantOptions.filter((opt) =>
      opt.label.toLowerCase().includes(query)
    ).slice(0, 5);
  }, [searchQuery, occupantOptions]);

  // Obtenir les informations de caution pour l'occupant sélectionné
  const cautionInfo = useMemo(() => {
    if (!selectedOccupant) return null;
    const occupantNom = selectedOccupant.occupantNom;
    return cautions[occupantNom] || null;
  }, [selectedOccupant, cautions]);

  // Calculer le montant total dû selon le type
  const montantTotalDu = useMemo(() => {
    if (!selectedOccupant) return 0;
    
    if (isCaution) {
      // Pour la caution, utiliser le montant de la caution (généralement 2-3 mois de loyer)
      if (cautionInfo) {
        return cautionInfo.montant;
      }
      // Par défaut, 2 mois de loyer
      return selectedOccupant.montantDu * 2;
    } else {
      return selectedOccupant.montantDu;
    }
  }, [selectedOccupant, isCaution, cautionInfo]);

  // Calculer le reste à payer
  const resteAPayer = useMemo(() => {
    const recu = parseFloat(montantRecu) || 0;
    return Math.max(0, montantTotalDu - recu);
  }, [montantRecu, montantTotalDu]);

  // Déterminer le statut du paiement
  const statutPaiement = useMemo(() => {
    const recu = parseFloat(montantRecu) || 0;
    if (recu === 0) return null;
    if (recu < montantTotalDu) return 'partiel';
    if (recu >= montantTotalDu) return 'soldé';
    return null;
  }, [montantRecu, montantTotalDu]);

  // Pré-remplir avec les données fournies
  useEffect(() => {
    if (prefillData && isOpen && occupantOptions.length > 0) {
      // Trouver l'occupant correspondant par nom ou par sousUniteId
      const occupantOption = occupantOptions.find(
        (opt) => opt.occupantNom === prefillData.occupantNom || 
                 (prefillData.sousUniteId && opt.sousUniteId === prefillData.sousUniteId)
      );
      if (occupantOption) {
        setSelectedOccupant(occupantOption);
        setSearchQuery(occupantOption.label);
        setMontantRecu(prefillData.montant.toString());
        setIsCaution(false); // Par défaut, c'est un loyer (reliquat)
        setErrors({}); // Réinitialiser les erreurs
      } else {
        // Si l'occupant n'est pas trouvé, créer une option temporaire
        const tempOption: OccupantOption = {
          id: prefillData.sousUniteId || '',
          label: `${prefillData.occupantNom} - Reliquat`,
          factureId: '',
          montantDu: prefillData.montant,
          bienId: prefillData.bienId,
          sousUniteId: prefillData.sousUniteId,
          occupantNom: prefillData.occupantNom,
          unitId: prefillData.sousUniteId,
        };
        setSelectedOccupant(tempOption);
        setSearchQuery(tempOption.label);
        setMontantRecu(prefillData.montant.toString());
        setIsCaution(false);
        setErrors({});
      }
    } else if (!isOpen) {
      // Réinitialiser quand la modale se ferme
      setSelectedOccupant(null);
      setSearchQuery('');
      setMontantRecu('');
      setIsCaution(false);
      setErrors({});
    }
  }, [prefillData, isOpen, occupantOptions]);

  // Mettre à jour le montant reçu quand un occupant est sélectionné ou que le type change
  useEffect(() => {
    if (selectedOccupant && !prefillData) {
      if (isCaution) {
        // Pour la caution, pré-remplir avec le montant de la caution si disponible
        if (cautionInfo) {
          setMontantRecu(cautionInfo.versee ? '0' : cautionInfo.montant.toString());
        } else {
          setMontantRecu((selectedOccupant.montantDu * 2).toString());
        }
      } else {
        setMontantRecu(selectedOccupant.montantDu.toString());
      }
    }
  }, [selectedOccupant, isCaution, cautionInfo, prefillData]);

  // Gérer le clic en dehors des suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectOccupant = (occupant: OccupantOption) => {
    setSelectedOccupant(occupant);
    setSearchQuery(occupant.label);
    setShowSuggestions(false);
    setErrors({});
  };

  const handleMontantChange = (value: string) => {
    setMontantRecu(value);
    if (errors.montantRecu) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.montantRecu;
        return newErrors;
      });
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    // Validation stricte : occupant requis
    if (!selectedOccupant) {
      newErrors.occupant = 'Veuillez sélectionner un occupant';
    }
    
    // Validation stricte : montant requis et positif
    const montant = parseFloat(montantRecu);
    if (!montantRecu || isNaN(montant)) {
      newErrors.montantRecu = 'Le montant est requis';
    } else if (montant <= 0) {
      newErrors.montantRecu = 'Le montant doit être supérieur à 0';
    } else if (montant < 0) {
      newErrors.montantRecu = 'Le montant ne peut pas être négatif';
    }
    
    if (!datePaiement) {
      newErrors.datePaiement = 'La date de paiement est requise';
    }
    
    if (isCaution && cautionInfo?.versee) {
      newErrors.caution = 'La caution a déjà été versée pour cet occupant';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    if (!selectedOccupant || !selectedOccupant.unitId) {
      setErrors({ occupant: 'Veuillez sélectionner un occupant avec une unité valide' });
      return;
    }

    try {
      // Créer un FormData pour la Server Action
      const formData = new FormData();
      formData.append('unitId', selectedOccupant.unitId);
      formData.append('montantVerse', montantRecu);
      formData.append('type', isCaution ? 'CAUTION' : 'LOYER');
      
      // Convertir le mode de paiement au format Prisma
      let paymentMode = 'ESPECES';
      if (modePaiement === 'virement') paymentMode = 'VIREMENT';
      else if (modePaiement === 'mobile_money') paymentMode = 'MOBILE_MONEY';
      else if (modePaiement === 'cheque') paymentMode = 'CHEQUE';
      
      formData.append('modePaiement', paymentMode);
      if (datePaiement) {
        formData.append('date', datePaiement);
      }
      if (note) {
        formData.append('note', note);
      }
      if (selectedOccupant.tenantId) {
        formData.append('tenantId', selectedOccupant.tenantId);
      }

      // Appeler la Server Action pour enregistrer le paiement
      await createPayment(formData);

      console.log('Paiement enregistré avec succès');

    // Si l'option d'impression est activée, créer une facture temporaire et ouvrir le reçu
    if (imprimerReçu && selectedOccupant) {
      // Récupérer le nom du bien depuis le label ou depuis l'API
      const bienNom = selectedOccupant.label.split(' - ')[1] || '';
      
      const factureTemp: Facture = {
        id: `RECU-${Date.now()}`,
        bienId: selectedOccupant.bienId,
        bienNom: bienNom,
        sousUniteId: selectedOccupant.sousUniteId,
        sousUniteNom: selectedOccupant.sousUniteId ? selectedOccupant.label.split(' - ')[1] : undefined,
        occupant: selectedOccupant.occupantNom,
        montant: isCaution ? 0 : parseFloat(montantRecu),
        charges: 0,
        total: parseFloat(montantRecu),
        statut: 'payé',
        dateEmission: datePaiement,
        dateEcheance: datePaiement,
        datePaiement: datePaiement,
      };
      
      // Stocker temporairement la facture dans sessionStorage pour l'impression
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('factureTemp', JSON.stringify(factureTemp));
        sessionStorage.setItem('isReçuPaiement', 'true');
        // Ouvrir le reçu dans une nouvelle fenêtre
        const reçuUrl = `/facturation/${factureTemp.id}`;
        window.open(reçuUrl, '_blank');
      }
    }

      // Réinitialiser le formulaire
      setSelectedOccupant(null);
      setSearchQuery('');
      setMontantRecu('');
      setIsCaution(false);
      setModePaiement('especes');
      setDatePaiement(new Date().toISOString().split('T')[0]);
      setNote('');
      setErrors({});
      setImprimerReçu(false);

      // Rafraîchir la page pour synchroniser les données
      router.refresh();

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (error) {
      console.error('Erreur lors de l\'enregistrement du paiement:', error);
      const errorMessage = error instanceof Error ? error.message : 'Une erreur est survenue lors de l\'enregistrement';
      setErrors({ submit: errorMessage });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount).replace(/\u202F/g, ' ') + ' FCFA';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const primaryColor = isCaution ? '#7c3aed' : '#16a34a'; // Violet pour caution, Vert pour loyer
  const primaryColorHover = isCaution ? '#6d28d9' : '#15803d';

  return (
    <div className="space-y-6">
      {/* Recherche de l'entité */}
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          <Search className="w-4 h-4 text-[#0047AB]" />
          Rechercher un occupant
        </label>
        <div className="relative" ref={suggestionsRef}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
                if (!e.target.value) {
                  setSelectedOccupant(null);
                  setMontantRecu('');
                }
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Ex: Jean Dupont - Studio 2"
              className={`w-full pl-12 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
                errors.occupant ? 'border-red-300' : 'border-gray-200'
              }`}
            />
          </div>

          {/* Suggestions d'autocomplétion */}
          {showSuggestions && filteredSuggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {filteredSuggestions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectOccupant(option)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{option.label.split(' - ')[0]}</div>
                      <div className="text-sm text-gray-500">{option.label.split(' - ')[1]}</div>
                    </div>
                    <div className="text-sm font-semibold text-gray-700">
                      {formatCurrency(option.montantDu)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {errors.occupant && (
            <p className="mt-1 text-sm text-red-600">{errors.occupant}</p>
          )}
        </div>
        
        {/* Affichage des informations de l'occupant sélectionné */}
        {selectedOccupant && (
          <div className="mt-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <User className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-semibold text-blue-900">Informations de l'occupant</span>
            </div>
            <div className="space-y-1 text-sm text-blue-800">
              <p><span className="font-medium">Nom:</span> {selectedOccupant.occupantNom}</p>
              <p><span className="font-medium">Bien:</span> {selectedOccupant.label.split(' - ')[1] || 'N/A'}</p>
              <p><span className="font-medium">Loyer mensuel:</span> {formatCurrency(selectedOccupant.montantDu)}</p>
            </div>
          </div>
        )}
      </div>

      {/* Case à cocher pour la caution */}
      {selectedOccupant && (
        <div className="flex items-center gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <input
            type="checkbox"
            id="isCaution"
            checked={isCaution}
            onChange={(e) => {
              setIsCaution(e.target.checked);
              setErrors({});
            }}
            className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
          />
          <label htmlFor="isCaution" className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
            <Shield className="w-4 h-4 text-purple-600" />
            <span>S'agit-il d'une caution (Dépôt de garantie) ?</span>
          </label>
        </div>
      )}

      {/* Historique des Cautions */}
      {selectedOccupant && isCaution && cautionInfo && (
        <div className={`border-2 rounded-lg p-4 ${
          cautionInfo.versee 
            ? 'bg-green-50 border-green-200' 
            : 'bg-blue-50 border-blue-200'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            <Shield className={`w-5 h-5 ${cautionInfo.versee ? 'text-green-600' : 'text-blue-600'}`} />
            <span className={`text-sm font-medium ${cautionInfo.versee ? 'text-green-900' : 'text-blue-900'}`}>
              Historique de la caution
            </span>
          </div>
          {cautionInfo.versee ? (
            <div>
              <div className="text-sm text-green-800 mb-1">
                ✓ Caution déjà versée le {cautionInfo.date ? formatDate(cautionInfo.date) : 'N/A'}
              </div>
              <div className="text-xs text-green-700">
                Montant : {formatCurrency(cautionInfo.montant)}
              </div>
            </div>
          ) : (
            <div>
              <div className="text-sm text-blue-800 mb-1">
                ⚠ Caution non versée
              </div>
              <div className="text-xs text-blue-700">
                Montant attendu : {formatCurrency(cautionInfo.montant)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Détails de la dette */}
      {selectedOccupant && (
        <div className={`border-2 rounded-lg p-4 ${
          isCaution ? 'bg-purple-50 border-purple-200' : 'bg-green-50 border-green-200'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className={`w-5 h-5 ${isCaution ? 'text-purple-600' : 'text-green-600'}`} />
            <span className={`text-sm font-medium ${isCaution ? 'text-purple-900' : 'text-green-900'}`}>
              Montant Total dû
            </span>
          </div>
          <div className={`text-2xl font-bold ${isCaution ? 'text-purple-900' : 'text-green-900'}`}>
            {formatCurrency(montantTotalDu)}
          </div>
          <p className={`text-xs mt-1 ${isCaution ? 'text-purple-700' : 'text-green-700'}`}>
            {isCaution ? 'Dépôt de garantie requis' : 'Montant total dû pour le mois en cours'}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Montant reçu */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <span style={{ color: primaryColor }}>
              <XOFIcon size={16} />
            </span>
            Montant reçu
          </label>
          <input
            type="number"
            value={montantRecu}
            onChange={(e) => handleMontantChange(e.target.value)}
            placeholder="0.00"
            min="0"
            step="0.01"
            disabled={!selectedOccupant}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:border-transparent outline-none transition-all text-lg font-semibold ${
              errors.montantRecu
                ? 'border-red-300 focus:ring-red-500'
                : `border-gray-200 focus:ring-[${primaryColor}]`
            } ${!selectedOccupant ? 'bg-gray-50 cursor-not-allowed' : ''}`}
            style={{ 
              '--tw-ring-color': primaryColor,
            } as React.CSSProperties}
          />
          {selectedOccupant && (
            <p className="mt-1 text-xs text-gray-500">
              Modifiable pour les paiements partiels
            </p>
          )}
          {errors.montantRecu && (
            <p className="mt-1 text-sm text-red-600">{errors.montantRecu}</p>
          )}
          {errors.caution && (
            <p className="mt-1 text-sm text-red-600">{errors.caution}</p>
          )}
        </div>

        {/* Calcul du reste à payer */}
        {selectedOccupant && montantRecu && parseFloat(montantRecu) > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">Reste à payer</span>
              <span className="text-xl font-bold text-gray-900">
                {formatCurrency(resteAPayer)}
              </span>
            </div>
            {statutPaiement && (
              <div className="space-y-2 mt-2 pt-3 border-t border-gray-200">
                {statutPaiement === 'partiel' ? (
                  <>
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-orange-600" />
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200">
                        Paiement Partiel
                      </span>
                    </div>
                    {/* Message d'avertissement pour paiement partiel */}
                    <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-orange-800">
                          <span className="font-semibold">Attention,</span> un reliquat de{' '}
                          <span className="font-bold">{formatCurrency(resteAPayer)}</span> sera reporté.
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                      Soldé
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mode de paiement */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="w-4 h-4" style={{ color: primaryColor }} />
            Mode de paiement
          </label>
          <select
            value={modePaiement}
            onChange={(e) => setModePaiement(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
          >
            <option value="especes">Espèces</option>
            <option value="virement">Virement</option>
            <option value="mobile_money">Mobile Money</option>
            <option value="cheque">Chèque</option>
          </select>
        </div>

        {/* Date du paiement */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Calendar className="w-4 h-4" style={{ color: primaryColor }} />
            Date du paiement
          </label>
          <input
            type="date"
            value={datePaiement}
            onChange={(e) => setDatePaiement(e.target.value)}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all ${
              errors.datePaiement ? 'border-red-300' : 'border-gray-200'
            }`}
          />
          {errors.datePaiement && (
            <p className="mt-1 text-sm text-red-600">{errors.datePaiement}</p>
          )}
        </div>

        {/* Note/Référence */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <FileText className="w-4 h-4" style={{ color: primaryColor }} />
            Note / Référence <span className="text-gray-400 font-normal">(optionnel)</span>
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ex: Numéro de transaction, référence virement..."
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all"
          />
        </div>

        {/* Résumé du paiement */}
        {selectedOccupant && montantRecu && parseFloat(montantRecu) > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Montant à encaisser</span>
              <span className="text-xl font-bold text-gray-900">
                {formatCurrency(parseFloat(montantRecu))}
              </span>
            </div>
            <div className="text-sm text-gray-600 mt-2">
              Type : {isCaution ? 'Dépôt de garantie (Caution)' : 'Loyer mensuel'}
            </div>
          </div>
        )}

        {/* Option d'impression du reçu */}
        {selectedOccupant && montantRecu && parseFloat(montantRecu) > 0 && (
          <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <input
              type="checkbox"
              id="imprimerReçu"
              checked={imprimerReçu}
              onChange={(e) => setImprimerReçu(e.target.checked)}
              className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
            />
            <label htmlFor="imprimerReçu" className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
              <Printer className="w-4 h-4 text-blue-600" />
              <span>Imprimer le reçu après validation</span>
            </label>
          </div>
        )}

        {/* Message d'erreur de soumission */}
        {errors.submit && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <XCircle className="w-4 h-4" />
            <span>Annuler</span>
          </button>
          <button
            type="submit"
            className="flex-1 px-4 py-3 rounded-lg text-white font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
            style={{ 
              backgroundColor: primaryColor,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = primaryColorHover;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = primaryColor;
            }}
          >
            <CheckCircle className="w-4 h-4" />
            <span>Confirmer l'encaissement</span>
          </button>
        </div>
      </form>
    </div>
  );
}
