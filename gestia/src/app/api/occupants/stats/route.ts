import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { transformTenantToOccupant } from '@/lib/transformations';

// Cache la réponse pendant 30 secondes
export const revalidate = 30;

export async function GET() {
  try {
    // Paralléliser les requêtes de comptage et de récupération
    const [totalOccupants, occupantsActifs, occupantsEnRetard, occupants] = await Promise.all([
      // Récupérer le nombre total d'occupants
      prisma.tenant.count(),
      // Récupérer le nombre d'occupants actifs
      prisma.tenant.count({
        where: {
          statut: 'ACTIF',
        },
      }),
      // Récupérer le nombre d'occupants en retard
      prisma.tenant.count({
        where: {
          statut: 'EN_RETARD',
        },
      }),
      // Récupérer tous les occupants avec leurs informations (seulement les champs nécessaires)
      prisma.tenant.findMany({
        select: {
          id: true,
          nom: true,
          telephone: true,
          email: true,
          cni: true,
          dateEntree: true,
          statut: true,
          montantCaution: true,
          unitId: true,
          unit: {
            select: {
              id: true,
              prix: true,
              type: true,
              parentPropertyId: true,
              parentProperty: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
    ]);

    // Transformer les données Prisma en format compatible avec l'interface Occupant
    // Utiliser la fonction de transformation standardisée
    // Note: Les tenants ont toujours un statut (pas de 'vacant'), 'vacant' est uniquement pour les unités sans tenant
    const occupantsFormatted = occupants.map((tenant) => transformTenantToOccupant(tenant));

    return NextResponse.json({
      totalOccupants,
      occupantsActifs,
      occupantsEnRetard,
      occupants: occupantsFormatted,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques des occupants:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

