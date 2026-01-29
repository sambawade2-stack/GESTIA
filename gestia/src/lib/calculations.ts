/**
 * Interface pour les paramètres de calcul du solde d'entrée
 */
export interface MoveInBalanceParams {
  monthlyRent: number; // Loyer mensuel
  securityDeposit: number; // Caution (souvent 1 ou 2 fois le loyer)
  agencyFees: number; // Frais d'agence
  entryDate: Date | string; // Date d'entrée
}

/**
 * Interface pour le résultat du calcul
 */
export interface MoveInBalanceResult {
  monthlyRent: number; // Loyer mensuel complet
  proratedRent: number; // Loyer au prorata (si entrée en milieu de mois)
  securityDeposit: number; // Caution
  agencyFees: number; // Frais d'agence
  total: number; // Total à payer
  daysInMonth: number; // Nombre de jours dans le mois
  daysRemaining: number; // Nombre de jours restants dans le mois (pour le prorata)
  isProrated: boolean; // Indique si le loyer est calculé au prorata
}

/**
 * Calcule le solde à payer lors de l'installation d'un occupant
 * 
 * @param params - Paramètres de calcul
 * @returns Résultat détaillé du calcul
 */
export function calculateMoveInBalance(params: MoveInBalanceParams): MoveInBalanceResult {
  const { monthlyRent, securityDeposit, agencyFees, entryDate } = params;

  // Convertir la date d'entrée en objet Date si c'est une string
  const entry = typeof entryDate === 'string' ? new Date(entryDate) : entryDate;
  
  // Obtenir le premier jour du mois d'entrée
  const firstDayOfMonth = new Date(entry.getFullYear(), entry.getMonth(), 1);
  
  // Obtenir le dernier jour du mois d'entrée
  const lastDayOfMonth = new Date(entry.getFullYear(), entry.getMonth() + 1, 0);
  
  // Calculer le nombre de jours dans le mois
  const daysInMonth = lastDayOfMonth.getDate();
  
  // Calculer le jour d'entrée (1-31)
  const entryDay = entry.getDate();
  
  // Calculer le nombre de jours restants dans le mois (inclus le jour d'entrée)
  const daysRemaining = daysInMonth - entryDay + 1;
  
  // Déterminer si le loyer doit être calculé au prorata
  // Si l'entrée est le 1er du mois, pas de prorata
  const isProrated = entryDay > 1;
  
  // Calculer le loyer au prorata si nécessaire
  const proratedRent = isProrated
    ? Math.round((monthlyRent / daysInMonth) * daysRemaining)
    : monthlyRent;
  
  // Calculer le total
  const total = proratedRent + securityDeposit + agencyFees;
  
  return {
    monthlyRent,
    proratedRent,
    securityDeposit,
    agencyFees,
    total,
    daysInMonth,
    daysRemaining,
    isProrated,
  };
}
