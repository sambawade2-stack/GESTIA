// Interfaces TypeScript pour les types de données
// Les données mockées ont été supprimées - utilisez Prisma pour récupérer les données réelles

export interface Transaction {
  id: string;
  date: string;
  description: string;
  bien: string;
  montant: number;
  statut: 'payé' | 'en_attente' | 'retard';
}

export interface Alerte {
  id: string;
  type: 'contrat' | 'facture';
  titre: string;
  description: string;
  date: string;
  urgence: 'faible' | 'moyenne' | 'haute';
}

export type StatutUnite = 'régulier' | 'en_retard' | 'préavis' | 'vacant';

export interface SousUnite {
  id: string;
  nom: string;
  type: 'appartement' | 'studio' | 'chambre';
  loyer: number;
  statut: StatutUnite;
  occupant?: string;
}

export interface Bien {
  id: string;
  nom: string;
  type: 'maison' | 'magasin' | 'cantine' | 'appartement' | 'immeuble';
  adresse: string;
  loyer: number;
  statut: 'occupé' | 'libre';
  occupant?: string;
  sousUnites?: SousUnite[]; // Pour les biens parent (maisons/immeubles)
  parentId?: string; // Pour les sous-unités
}

export interface Occupant {
  id: string;
  nom: string;
  telephone: string;
  email?: string;
  bienId: string;
  bienNom: string;
  sousUniteId?: string;
  sousUniteNom?: string;
  dateEntree: string;
  statut: 'régulier' | 'en_retard' | 'préavis' | 'vacant';
}

export interface Facture {
  id: string;
  numero?: string;
  date?: string;
  bien?: string;
  bienId?: string;
  bienNom?: string;
  sousUniteId?: string;
  sousUniteNom?: string;
  occupant: string;
  montant: number;
  charges?: number;
  total?: number;
  dateEmission?: string;
  dateEcheance?: string;
  datePaiement?: string;
  statut: 'brouillon' | 'envoyé' | 'payé' | 'en_retard';
}

// Données mockées supprimées - utilisez Prisma pour récupérer les données réelles
export const mockTransactions: Transaction[] = [];
export const mockAlertes: Alerte[] = [];
export const mockBiens: Bien[] = [];
export const mockOccupants: Occupant[] = [];
export const mockFactures: Facture[] = [];

// KPI Data - à remplacer par des calculs réels depuis Prisma
export const kpiData = {
  revenusMensuels: 0,
  impayes: 0,
  tauxOccupation: 0,
};
