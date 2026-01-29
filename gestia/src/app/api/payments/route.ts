import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Cache la réponse pendant 30 secondes
export const revalidate = 30;

export async function GET() {
  try {
    const payments = await prisma.payment.findMany({
      select: {
        id: true,
        date: true,
        type: true,
        montantVerse: true,
        status: true,
        unit: {
          select: {
            type: true,
            parentProperty: {
              select: {
                name: true,
              },
            },
            tenant: {
              select: {
                nom: true,
              },
            },
          },
        },
        tenant: {
          select: {
            nom: true,
          },
        },
      },
      orderBy: {
        date: 'desc',
      },
    });

    // Transformer les paiements en transactions pour l'affichage
    const transactions = payments.map((payment) => {
      // Mapper le statut Prisma vers le statut Transaction
      let statut: 'payé' | 'en_attente' | 'retard' = 'en_attente';
      if (payment.status === 'PAID') {
        statut = 'payé';
      } else if (payment.status === 'PARTIAL') {
        statut = 'en_attente';
      } else if (payment.status === 'PENDING') {
        statut = 'en_attente';
      }

      // Déterminer le nom du bien
      const bienNom = payment.unit?.parentProperty?.name || payment.unit?.type || 'N/A';

      // Créer la description
      const description = `${payment.type === 'LOYER' ? 'Loyer' : 'Caution'} - ${payment.unit?.tenant?.nom || 'N/A'}`;

      return {
        id: payment.id,
        date: payment.date.toISOString(),
        description: description,
        bien: bienNom,
        montant: payment.montantVerse,
        statut: statut,
      };
    });

    return NextResponse.json(transactions);
  } catch (error) {
    console.error('Erreur lors de la récupération des paiements:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des paiements' },
      { status: 500 }
    );
  }
}

