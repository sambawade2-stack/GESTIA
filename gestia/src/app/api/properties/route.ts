import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { transformProperty } from '@/lib/transformations';

// Cache la réponse pendant 60 secondes
export const revalidate = 60;

export async function GET() {
  try {
    const properties = await prisma.property.findMany({
      select: {
        id: true,
        name: true,
        address: true,
        ownerName: true,
        ownerPhone: true,
        imageUrl: true,
        createdAt: true,
        units: {
          select: {
            id: true,
            type: true,
            prix: true,
            surface: true,
            numeroCompteur: true,
            tenant: {
              select: {
                id: true,
                nom: true,
                statut: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Transformer les données pour la compatibilité avec le frontend
    // Utiliser la fonction de transformation standardisée pour les propriétés
    const propertiesFormatted = properties.map((property) => {
      const propertyTransformed = transformProperty(property as any);
      return {
        ...propertyTransformed,
        units: property.units.map((unit) => ({
          ...unit,
          loyer: unit.prix, // Standardiser : prix → loyer
        })),
      };
    });

    return NextResponse.json(propertiesFormatted);
  } catch (error) {
    console.error('Erreur lors de la récupération des propriétés:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

