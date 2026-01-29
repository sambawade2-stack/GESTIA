import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { transformProperty, transformUnit } from '@/lib/transformations';

export async function GET() {
  try {
    const units = await prisma.unit.findMany({
      include: {
        parentProperty: true,
        tenant: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Transformer les données pour correspondre au format attendu par le frontend
    // Utiliser les fonctions de transformation standardisées
    const transformedUnits = units.map((unit) => {
      const unitTransformed = transformUnit(unit);
      const propertyTransformed = transformProperty(unit.parentProperty);
      
      return {
        ...unitTransformed,
        parentProperty: {
          id: propertyTransformed.id,
          nom: propertyTransformed.nom, // Utiliser 'nom' au lieu de 'name'
        },
        tenant: unit.tenant ? {
          id: unit.tenant.id,
          nom: unit.tenant.nom,
        } : null,
      };
    });

    return NextResponse.json(transformedUnits);
  } catch (error) {
    console.error('Erreur lors de la récupération des unités:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

