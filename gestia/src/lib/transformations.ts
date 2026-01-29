/**
 * Fonctions utilitaires pour transformer les données Prisma vers le format Frontend
 * et vice-versa. Cela garantit la cohérence dans toute l'application.
 */

import { Tenant, TenantStatus, Unit, Property, Payment } from '@prisma/client';

// Types Frontend (format attendu par le frontend)
export interface OccupantFrontend {
  id: string;
  nom: string;
  telephone: string;
  email?: string;
  cni?: string;
  bien: string;
  bienId: string;
  bienNom?: string;
  sousUniteId?: string;
  sousUniteNom?: string;
  dateEntree: string;
  loyer: number;
  statut: 'actif' | 'en_retard' | 'préavis' | 'inactif'; // Note: 'vacant' n'est pas un statut de tenant, c'est un état d'unité
  montantCaution?: number;
}

export interface PropertyFrontend {
  id: string;
  nom: string;
  adresse: string;
  ownerName: string;
  ownerPhone?: string;
  imageUrl?: string;
  createdAt: Date;
}

export interface UnitFrontend {
  id: string;
  type: string;
  loyer: number; // Prix transformé en loyer
  surface?: number;
  numeroCompteur?: string;
  parentPropertyId: string;
}

/**
 * Transforme un statut TenantStatus (Prisma) vers le format frontend
 */
export function transformTenantStatus(status: TenantStatus): 'actif' | 'en_retard' | 'préavis' | 'inactif' {
  switch (status) {
    case 'ACTIF':
      return 'actif';
    case 'EN_RETARD':
      return 'en_retard';
    case 'PREAVIS':
      return 'préavis';
    case 'INACTIF':
      return 'inactif';
    default:
      return 'actif';
  }
}

/**
 * Transforme un statut frontend vers TenantStatus (Prisma)
 */
export function transformStatusToPrisma(status: string): TenantStatus {
  switch (status.toLowerCase()) {
    case 'actif':
      return 'ACTIF';
    case 'en_retard':
      return 'EN_RETARD';
    case 'préavis':
    case 'preavis':
      return 'PREAVIS';
    case 'inactif':
      return 'INACTIF';
    default:
      return 'ACTIF';
  }
}

/**
 * Transforme une Property Prisma vers le format frontend
 */
export function transformProperty(property: Property): PropertyFrontend {
  return {
    id: property.id,
    nom: property.name, // name → nom
    adresse: property.address, // address → adresse
    ownerName: property.ownerName,
    ownerPhone: property.ownerPhone || undefined,
    imageUrl: property.imageUrl || undefined,
    createdAt: property.createdAt,
  };
}

/**
 * Transforme une Unit Prisma vers le format frontend
 */
export function transformUnit(unit: Unit & { parentProperty?: { name: string } }): UnitFrontend {
  return {
    id: unit.id,
    type: unit.type,
    loyer: unit.prix, // prix → loyer
    surface: unit.surface || undefined,
    numeroCompteur: unit.numeroCompteur || undefined,
    parentPropertyId: unit.parentPropertyId,
  };
}

/**
 * Transforme un Tenant Prisma avec ses relations vers le format frontend
 */
export function transformTenantToOccupant(
  tenant: Tenant & {
    unit?: (Unit & { parentProperty?: { id: string; name: string } }) | null;
  }
): OccupantFrontend {
  return {
    id: tenant.id,
    nom: tenant.nom,
    telephone: tenant.telephone,
    email: tenant.email || undefined,
    cni: tenant.cni || undefined,
    bien: tenant.unit?.parentProperty?.name || 'N/A',
    bienId: tenant.unit?.parentPropertyId || '',
    bienNom: tenant.unit?.parentProperty?.name || 'N/A',
    sousUniteId: tenant.unitId || undefined,
    sousUniteNom: tenant.unit?.type || undefined,
    dateEntree: tenant.dateEntree?.toISOString() || new Date().toISOString(),
    statut: transformTenantStatus(tenant.statut),
    loyer: tenant.unit?.prix || 0, // prix → loyer
    montantCaution: tenant.montantCaution || undefined,
  };
}
