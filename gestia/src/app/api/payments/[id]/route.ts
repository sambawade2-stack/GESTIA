import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: paymentId } = await params;

    if (!paymentId) {
      return NextResponse.json(
        { error: 'ID de paiement requis' },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        unit: {
          include: {
            parentProperty: true,
            tenant: true,
          },
        },
        tenant: true,
      },
    });

    if (!payment) {
      return NextResponse.json(
        { error: 'Paiement non trouvé' },
        { status: 404 }
      );
    }

    // Transformer le paiement en transaction pour l'affichage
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

    const transaction = {
      id: payment.id,
      date: payment.date.toISOString(),
      description: description,
      bien: bienNom,
      montant: payment.montantVerse,
      statut: statut,
      // Informations supplémentaires
      type: payment.type,
      modePaiement: payment.modePaiement,
      reliquat: payment.reliquat,
      note: payment.note,
      invoiceNumber: payment.invoiceNumber,
      agencyFees: payment.agencyFees,
      netToOwner: payment.netToOwner,
      occupantNom: payment.tenant?.nom || payment.unit?.tenant?.nom || 'N/A',
      occupantTelephone: payment.tenant?.telephone || payment.unit?.tenant?.telephone || null,
    };

    return NextResponse.json(transaction);
  } catch (error) {
    console.error('Erreur lors de la récupération du paiement:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération du paiement' },
      { status: 500 }
    );
  }
}

