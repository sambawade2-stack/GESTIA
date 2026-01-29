import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Cache la réponse pendant 30 secondes
export const revalidate = 30;

export async function GET() {
  try {
    const maintenant = new Date();
    const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0, 23, 59, 59);

    // Paralléliser toutes les requêtes pour améliorer les performances
    const [payments, paiementsMois, allTenants] = await Promise.all([
      // Récupérer tous les paiements (seulement les champs nécessaires)
      prisma.payment.findMany({
        select: {
          id: true,
          montantVerse: true,
          status: true,
        },
        orderBy: {
          date: 'desc',
        },
      }),
      // 1. Reliquats des paiements partiels ou en attente du mois en cours
      prisma.payment.findMany({
        where: {
          type: 'LOYER',
          date: {
            gte: debutMois,
            lte: finMois,
          },
        },
        select: {
          status: true,
          reliquat: true,
        },
      }),
      // 2. Loyers non payés (tenants qui n'ont pas payé du tout ce mois)
      prisma.tenant.findMany({
        where: {
          unit: {
            isNot: null,
          },
          statut: {
            in: ['ACTIF', 'EN_RETARD'],
          },
        },
        select: {
          id: true,
          statut: true,
          unit: {
            select: {
              id: true,
              prix: true,
            },
          },
          payments: {
            where: {
              type: 'LOYER',
              date: {
                gte: debutMois,
                lte: finMois,
              },
            },
            select: {
              id: true,
              montantVerse: true,
            },
          },
        },
      }),
    ]);

    // Calculer les revenus perçus (paiements avec statut PAID)
    const totalRevenus = payments
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + p.montantVerse, 0);

    // Calculer les montants en attente (paiements avec statut PARTIAL ou PENDING)
    const totalEnAttente = payments
      .filter((p) => p.status === 'PARTIAL' || p.status === 'PENDING')
      .reduce((sum, p) => sum + p.montantVerse, 0);

    const reliquatsImpayes = paiementsMois
      .filter((p) => (p.status === 'PARTIAL' || p.status === 'PENDING') && p.reliquat > 0)
      .reduce((sum, p) => sum + p.reliquat, 0);

    // Filtrer les tenants qui ont un loyer > 0 et aucun paiement ce mois
    // OU qui ont le statut EN_RETARD (même s'ils ont fait un paiement partiel)
    const lateTenants = allTenants.filter((tenant) => {
      if (!tenant.unit || !tenant.unit.prix || tenant.unit.prix <= 0) return false;
      
      // Si le tenant a le statut EN_RETARD, il est toujours considéré en retard
      if (tenant.statut === 'EN_RETARD') {
        return true;
      }
      
      // Sinon, vérifier s'il n'a pas payé du tout ce mois
      return tenant.payments.length === 0;
    });

    const loyersNonPayes = lateTenants.reduce((sum, tenant) => {
      if (tenant.unit && tenant.unit.prix > 0) {
        // Si le tenant a le statut EN_RETARD, calculer le reliquat réel
        if (tenant.statut === 'EN_RETARD') {
          const totalVerseMois = tenant.payments.reduce((s, p) => s + p.montantVerse, 0);
          const reliquat = Math.max(0, tenant.unit.prix - totalVerseMois);
          return sum + reliquat;
        }
        // Sinon, c'est le loyer complet qui n'a pas été payé
        return sum + tenant.unit.prix;
      }
      return sum;
    }, 0);

    // Total des retards = reliquats + loyers non payés
    const totalRetard = reliquatsImpayes + loyersNonPayes;

    return NextResponse.json({
      totalRevenus,
      totalEnAttente,
      totalRetard,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques de finances:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

