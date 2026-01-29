import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { transformTenantToOccupant, transformTenantStatus } from '@/lib/transformations';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const occupantId = params.id;

    if (!occupantId) {
      return NextResponse.json(
        { error: 'ID de l\'occupant requis' },
        { status: 400 }
      );
    }

    // Récupérer l'occupant avec toutes ses relations
    const tenant = await prisma.tenant.findUnique({
      where: { id: occupantId },
      include: {
        unit: {
          include: {
            parentProperty: true,
          },
        },
        payments: {
          orderBy: {
            date: 'desc',
          },
          take: 20, // Derniers 20 paiements
        },
      },
    });

    if (!tenant) {
      return NextResponse.json(
        { error: 'Occupant non trouvé' },
        { status: 404 }
      );
    }

    // Transformer les données Prisma en format compatible avec l'interface Occupant
    // Utiliser la fonction de transformation standardisée
    const occupantBase = transformTenantToOccupant(tenant);
    
    const occupant = {
      ...occupantBase,
      email: tenant.email || '',
      dateFin: tenant.dateFin?.toISOString() || undefined,
      adresse: tenant.unit?.parentProperty ? 
        tenant.unit.parentProperty.address : 
        'N/A',
      typeBien: tenant.unit?.type === 'MAISON' ? 'maison' as const :
                tenant.unit?.type === 'MAGASIN' ? 'magasin' as const :
                tenant.unit?.type === 'CANTINE' ? 'cantine' as const :
                'appartement' as const,
      payments: tenant.payments.map((p) => ({
        id: p.id,
        montant: p.montantVerse,
        date: p.date.toISOString(),
        type: p.type === 'LOYER' ? 'Loyer' : 'Caution',
        reliquat: p.reliquat,
        modePaiement: p.modePaiement,
      })),
    };

    return NextResponse.json(occupant);
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'occupant:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

