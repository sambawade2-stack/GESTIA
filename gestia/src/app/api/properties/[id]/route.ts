import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Dans Next.js 16, les paramètres sont des Promises
    const { id: propertyId } = await params;

    if (!propertyId) {
      return NextResponse.json(
        { error: 'ID de propriété requis' },
        { status: 400 }
      );
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        units: {
          include: {
            tenant: true,
            payments: {
              orderBy: {
                date: 'desc',
              },
              take: 10, // Derniers 10 paiements
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!property) {
      return NextResponse.json(
        { error: 'Propriété non trouvée' },
        { status: 404 }
      );
    }

    // Transformer les données pour la compatibilité avec le frontend
    const propertyFormatted = {
      id: property.id,
      nom: property.name,
      adresse: property.address,
      ownerName: property.ownerName,
      ownerPhone: property.ownerPhone,
      imageUrl: property.imageUrl,
      createdAt: property.createdAt,
      units: property.units,
    };

    return NextResponse.json(propertyFormatted);
  } catch (error) {
    console.error('Erreur lors de la récupération de la propriété:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

