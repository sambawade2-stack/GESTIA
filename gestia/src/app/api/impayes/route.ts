import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Cache la réponse pendant 30 secondes
export const revalidate = 30;

export async function GET() {
  try {
    // Définir le mois en cours
    const maintenant = new Date();
    const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0, 23, 59, 59);
    const jourActuel = maintenant.getDate();

    // Récupérer la configuration d'abord pour pouvoir l'utiliser dans le filtre
    const config = await prisma.agencyConfig.findFirst();

    // Calculer la date limite pour les nouveaux arrivants du mois en cours
    // Si quelqu'un entre le jour X, la date d'exigibilité est le jour X du mois suivant
    // Pour qu'un occupant du mois en cours apparaisse, le jour actuel doit être >= jour d'entrée
    const jourMinEntree = jourActuel; // Si on est le 10, ceux entrés le 10 ou avant peuvent apparaître

    // Paralléliser les requêtes
    const [allTenants, cautionsPayments] = await Promise.all([
      // Récupérer tous les tenants actifs ou en retard avec leur unité et leurs paiements du mois en cours
      // Exclure les nouveaux arrivants dont la date d'exigibilité n'est pas encore passée
      prisma.tenant.findMany({
        where: {
          unit: {
            isNot: null, // L'occupant doit avoir une unité
          },
          statut: {
            in: ['ACTIF', 'EN_RETARD'], // Seulement les tenants actifs ou en retard
          },
          // Condition : Le locataire est arrivé AVANT le mois en cours
          // OU il est arrivé ce mois-ci mais la date d'exigibilité est passée (jour actuel >= jour d'entrée)
          OR: [
            // Cas 1 : Arrivé avant le mois en cours
            {
              dateEntree: {
                lt: debutMois, // Date d'entrée strictement avant le 1er du mois
              },
            },
            // Cas 2 : Arrivé ce mois-ci mais le jour d'exigibilité est passé
            // Si quelqu'un entre le 15 janvier, la date d'exigibilité est le 15 février
            // Pour qu'il apparaisse en janvier, il faut qu'on soit au 15 ou après
            // On filtre par dateEntree <= aujourd'hui pour ceux entrés ce mois
            {
              AND: [
                {
                  dateEntree: {
                    gte: debutMois,
                    lte: finMois,
                  },
                },
                // Vérifier que la date d'entrée est <= jour actuel du mois
                // Cela signifie que le jour d'exigibilité (même jour du mois suivant) est passé
                // On utilise extract(day from dateEntree) <= jourActuel
              ],
            },
          ],
        },
        select: {
          id: true,
          nom: true,
          telephone: true,
          dateEntree: true,
          unit: {
            select: {
              id: true,
              prix: true,
              type: true,
              parentProperty: {
                select: {
                  id: true,
                  name: true,
                },
              },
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
              date: true,
            },
            orderBy: {
              date: 'desc',
            },
          },
        },
      }),
      // Calculer le total des cautions encaissées
      prisma.payment.findMany({
        where: {
          type: 'CAUTION',
        },
        select: {
          montantVerse: true,
        },
      }),
    ]);

    // Filtrer manuellement les occupants du mois en cours dont la date d'exigibilité n'est pas passée
    // Car Prisma ne permet pas facilement de comparer juste le jour du mois
    const tenantsFiltres = allTenants.filter((tenant) => {
      // Si l'occupant est entré dans le mois en cours
      if (tenant.dateEntree) {
        const dateEntree = new Date(tenant.dateEntree);
        
        // Vérifier si c'est dans le mois en cours
        if (
          dateEntree.getFullYear() === maintenant.getFullYear() &&
          dateEntree.getMonth() === maintenant.getMonth()
        ) {
          // Calculer la date d'exigibilité (même jour du mois suivant)
          const jourEntree = dateEntree.getDate();
          const dateExigibilite = new Date(
            maintenant.getFullYear(),
            maintenant.getMonth() + 1,
            jourEntree
          );
          
          // Si la date d'exigibilité n'est pas encore passée, exclure
          if (maintenant < dateExigibilite) {
            return false;
          }
        }
      }
      return true;
    });

    // Transformer les données pour correspondre à l'interface Reliquat
    const reliquats = tenantsFiltres
      .map((tenant) => {
        const unit = tenant.unit;
        const property = unit?.parentProperty;
        
        if (!unit || !property || !unit.prix || unit.prix <= 0) return null;

        // Calculer le total versé ce mois pour cette unité
        const totalVerseMois = tenant.payments.reduce(
          (sum, payment) => sum + payment.montantVerse,
          0
        );

        // Le reliquat est le loyer mensuel moins ce qui a été versé ce mois
        const reliquat = unit.prix - totalVerseMois;

        // Si pas de reliquat, ne pas inclure cette unité
        if (reliquat <= 0) return null;

        // Trouver la date du dernier versement (du mois en cours ou le plus récent)
        const dernierVersement = tenant.payments.length > 0
          ? tenant.payments[0].date.toISOString()
          : tenant.dateEntree?.toISOString() || new Date().toISOString();

        return {
          id: `${unit.id}-${tenant.id}`,
          occupantId: tenant.id,
          occupantNom: tenant.nom,
          bienId: property.id,
          bienNom: property.name, // Nom de la propriété depuis Prisma
          sousUniteId: unit.id,
          sousUniteNom: unit.type,
          loyerMensuel: unit.prix,
          dejaVerse: totalVerseMois,
          reliquat: reliquat,
          dernierVersement: dernierVersement,
          maisonParent: property.name, // Nom de la propriété depuis Prisma
          maisonParentId: property.id,
          telephone: tenant.telephone,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    // Calculer les statistiques
    const detteTotale = reliquats.reduce((sum, r) => sum + r.reliquat, 0);
    const nombreLocataires = new Set(reliquats.map((r) => r.occupantId)).size;
    const cautionsSecurisees = cautionsPayments.reduce(
      (sum, p) => sum + p.montantVerse,
      0
    );

    return NextResponse.json({
      reliquats,
      stats: {
        detteTotale,
        nombreLocataires,
        cautionsSecurisees,
      },
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des impayés:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

