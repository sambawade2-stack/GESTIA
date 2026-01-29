import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Route dynamique (utilise request.url pour les paramètres de date)
export const dynamic = 'force-dynamic';
// Cache la réponse pendant 30 secondes pour améliorer les performances
// Le cache sera automatiquement invalidé après 30 secondes
export const revalidate = 30;

export async function GET(request: Request) {
  try {
    // Récupérer les paramètres de date depuis l'URL
    const { searchParams } = new URL(request.url);
    const dateDebutParam = searchParams.get('dateDebut');
    const dateFinParam = searchParams.get('dateFin');

    // Obtenir le jour actuel du mois
    const maintenant = new Date();
    const jourActuel = maintenant.getDate();
    
    // Récupérer la configuration de l'agence AVANT de calculer isCollecteEnCours
    const config = await prisma.agencyConfig.findFirst();
    let lateDayThreshold = config?.lateDayThreshold || 5; // Valeur par défaut
    
    // Calculer si on est en période de collecte
    const isCollecteEnCours = jourActuel <= lateDayThreshold;

    // Déterminer la période de filtrage
    let debutPeriode: Date;
    let finPeriode: Date;

    if (dateDebutParam && dateFinParam) {
      // Utiliser les dates fournies
      debutPeriode = new Date(dateDebutParam);
      debutPeriode.setHours(0, 0, 0, 0);
      finPeriode = new Date(dateFinParam);
      finPeriode.setHours(23, 59, 59, 999);
    } else {
      // Par défaut : mois en cours
      debutPeriode = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
      finPeriode = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0, 23, 59, 59);
    }

    // Paralléliser toutes les requêtes pour améliorer les performances
    const [tenants, units, paiementsMois] = await Promise.all([
      // Récupérer tous les tenants (seulement les champs nécessaires)
      prisma.tenant.findMany({
        select: {
          id: true,
          nom: true,
          statut: true,
          unit: {
            select: {
              id: true,
              prix: true,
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
      // Récupérer toutes les unités (seulement les champs nécessaires)
      prisma.unit.findMany({
        select: {
          id: true,
          prix: true,
          tenant: {
            select: {
              id: true,
            },
          },
        },
      }),
      // Récupérer les paiements du mois (seulement les champs nécessaires)
      prisma.payment.findMany({
        where: {
          type: 'LOYER',
          date: {
            gte: debutPeriode,
            lte: finPeriode,
          },
        },
        select: {
          id: true,
          montantVerse: true,
          status: true,
          reliquat: true,
          type: true,
        },
      }),
    ]);

    // Calculer les revenus de loyers (somme des paiements de loyer effectués ce mois)
    const revenusLoyers = paiementsMois
      .filter((p) => p.type === 'LOYER' && (p.status === 'PAID' || p.status === 'PARTIAL'))
      .reduce((sum, p) => sum + p.montantVerse, 0);

    // Créer la configuration par défaut si elle n'existe pas (en arrière-plan)
    if (!config) {
      prisma.agencyConfig.create({
        data: { lateDayThreshold: 5 },
      }).catch(() => {}); // Ignorer les erreurs
    }

    // Paralléliser les requêtes pour les commissions et cautions
    const [tousLesPaiements, paiementsCaution] = await Promise.all([
      // Calculer les revenus de commission (somme des frais d'agence de la période sélectionnée)
      prisma.payment.findMany({
        where: {
          agencyFees: {
            gt: 0, // Seulement les paiements avec des frais d'agence
          },
          date: {
            gte: debutPeriode,
            lte: finPeriode,
          },
        },
        select: {
          agencyFees: true,
        },
      }),
      // Calculer les revenus de cautions (somme des cautions payées dans la période)
      prisma.payment.findMany({
        where: {
          type: 'CAUTION',
          date: {
            gte: debutPeriode,
            lte: finPeriode,
          },
          status: {
            in: ['PAID', 'PARTIAL'],
          },
        },
        select: {
          montantVerse: true,
        },
      }),
    ]);

    // Somme totale des commissions perçues
    const revenusCommission = tousLesPaiements.reduce((sum, p) => {
      return sum + ((p as any).agencyFees || 0);
    }, 0);

    // Somme totale des cautions reçues dans la période
    const revenusCautions = paiementsCaution.reduce((sum, p) => {
      return sum + (p.montantVerse || 0);
    }, 0);

    // Revenus mensuels = seulement les loyers (pas les cautions)
    const revenusMensuels = revenusLoyers;

    // Calculer le taux d'occupation
    const totalUnits = units.length;
    const unitsOccupees = units.filter((u) => u.tenant !== null).length;
    const tauxOccupation = totalUnits > 0 ? Math.round((unitsOccupees / totalUnits) * 100) : 0;

    // Calculer lateTenantsCount : occupants dont le monthlyRent > 0 ET qui n'ont aucun paiement pour le mois actuel
    // Utiliser select au lieu de include pour optimiser
    const allTenants = await prisma.tenant.findMany({
      where: {
        unit: {
          isNot: null, // L'occupant doit avoir une unité
        },
        statut: {
          in: ['ACTIF', 'EN_RETARD'], // Seulement les tenants actifs ou en retard
        },
      },
        select: {
          id: true,
          statut: true,
          dateEntree: true, // Ajouter dateEntree pour vérifier si c'est un nouveau locataire
          unit: {
            select: {
              id: true,
              prix: true,
              parentPropertyId: true,
            },
          },
          payments: {
            where: {
              type: 'LOYER',
              date: {
                gte: debutPeriode,
                lte: finPeriode,
              },
            },
            select: {
              id: true,
              montantVerse: true,
            },
          },
        },
    });

    // Filtrer les tenants qui ont un loyer > 0 et aucun paiement ce mois
    // OU qui ont le statut EN_RETARD (même s'ils ont fait un paiement partiel)
    // MAIS exclure les nouveaux locataires qui viennent d'entrer ce mois-ci
    const lateTenants = allTenants.filter((tenant) => {
      if (!tenant.unit || !tenant.unit.prix || tenant.unit.prix <= 0) return false;
      
      // Si le tenant a le statut EN_RETARD, il est toujours considéré en retard
      if (tenant.statut === 'EN_RETARD') {
        return true;
      }
      
      // Vérifier si c'est un nouveau locataire qui vient d'entrer ce mois-ci
      if (tenant.dateEntree) {
        const dateEntree = new Date(tenant.dateEntree);
        const maintenant = new Date();
        
        // Si le locataire est entré ce mois-ci, exclure-le du calcul des impayés
        // Le premier loyer n'est dû qu'à la fin du mois d'entrée ou au mois suivant
        if (
          dateEntree.getFullYear() === maintenant.getFullYear() &&
          dateEntree.getMonth() === maintenant.getMonth()
        ) {
          // C'est un nouveau locataire ce mois-ci, ne pas le considérer comme en retard
          return false;
        }
      }
      
      // Sinon, vérifier s'il n'a pas payé du tout ce mois
      return tenant.payments.length === 0;
    });

    // Compter les tenants en retard
    const lateTenantsCount = lateTenants.length;

    // Calculer les impayés : 
    // 1. Reliquats des paiements partiels ou en attente du mois en cours (seulement ceux qui ont un reliquat > 0)
    const reliquatsImpayes = paiementsMois
      .filter((p) => (p.status === 'PARTIAL' || p.status === 'PENDING') && p.reliquat > 0)
      .reduce((sum, p) => sum + p.reliquat, 0);
    
    // 2. Loyers non payés (tenants qui n'ont pas payé du tout ce mois OU qui ont le statut EN_RETARD)
    // Exclure les nouveaux locataires qui viennent d'entrer ce mois-ci
    const loyersNonPayes = lateTenants.reduce((sum, tenant) => {
      if (tenant.unit && tenant.unit.prix > 0) {
        // Vérifier si c'est un nouveau locataire qui vient d'entrer ce mois-ci
        if (tenant.dateEntree) {
          const dateEntree = new Date(tenant.dateEntree);
          const maintenant = new Date();
          
          // Si le locataire est entré ce mois-ci, ne pas compter son loyer dans les impayés
          if (
            dateEntree.getFullYear() === maintenant.getFullYear() &&
            dateEntree.getMonth() === maintenant.getMonth()
          ) {
            return sum; // Ne pas ajouter ce loyer aux impayés
          }
        }
        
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
    
    // Total des impayés calculés = reliquats + loyers non payés
    const impayesCalcules = reliquatsImpayes + loyersNonPayes;
    
    // Si on est en période de collecte (jour <= seuil), on affiche 0 (montant neutre)
    // Sinon, on affiche le montant réel des impayés
    const impayes = isCollecteEnCours ? 0 : impayesCalcules;

    // Calculer le taux de recouvrement
    // Total théorique = revenus loyers + impayés calculés (ce qui devrait être encaissé)
    // On utilise impayesCalcules pour le calcul même en période de collecte
    const totalTheorique = revenusLoyers + impayesCalcules;
    // Total encaissé = revenus loyers (ce qui a été effectivement encaissé)
    const totalEncaisse = revenusLoyers;
    // Taux de recouvrement en pourcentage
    const tauxRecouvrement = totalTheorique > 0 
      ? Math.round((totalEncaisse / totalTheorique) * 100) 
      : 100;

    // Calculer les transactions récentes (derniers paiements) - seulement les champs nécessaires
    const transactionsRecentes = await prisma.payment.findMany({
      take: 10,
      orderBy: {
        date: 'desc',
      },
      select: {
        id: true,
        date: true,
        type: true,
        montantVerse: true,
        status: true,
        reliquat: true,
        unit: {
          select: {
            type: true,
            parentProperty: {
              select: {
                name: true,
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
    });

    // Transformer les transactions en format compatible
    const transactions = transactionsRecentes.map((p) => ({
      id: p.id,
      date: p.date.toISOString(),
      description: `${p.type === 'LOYER' ? 'Loyer' : 'Caution'} - ${p.tenant?.nom || 'N/A'}`,
      bien: p.unit?.parentProperty?.name || p.unit?.type || 'N/A',
      montant: p.montantVerse,
      statut: (p.status === 'PAID' ? 'payé' : p.status === 'PARTIAL' ? 'en_attente' : p.reliquat > 0 ? 'en_attente' : 'payé') as 'payé' | 'en_attente' | 'retard',
    }));

    // Calculer les alertes (unités avec paiements en retard)
    const alertes: Array<{
      id: string;
      type: 'contrat' | 'facture';
      titre: string;
      description: string;
      date: string;
      urgence: 'faible' | 'moyenne' | 'haute';
    }> = [];

    // Ne créer des alertes que si on a dépassé le seuil de retard
    // (c'est-à-dire si on n'est plus en période de collecte)
    if (!isCollecteEnCours) {
      // Vérifier tous les tenants actifs qui ont un reliquat ou qui n'ont pas payé
      allTenants.forEach((tenant) => {
        if (!tenant.unit || !tenant.unit.prix || tenant.unit.prix <= 0) return;
        
        // Exclure les nouveaux locataires qui viennent d'entrer ce mois-ci
        if (tenant.dateEntree) {
          const dateEntree = new Date(tenant.dateEntree);
          
          if (
            dateEntree.getFullYear() === maintenant.getFullYear() &&
            dateEntree.getMonth() === maintenant.getMonth()
          ) {
            return; // Ne pas créer d'alerte pour les nouveaux locataires
          }
        }
        
        // Calculer le total versé ce mois
        const totalVerseMois = tenant.payments.reduce((sum, p) => sum + p.montantVerse, 0);
        const reliquatReel = Math.max(0, tenant.unit.prix - totalVerseMois);
        
        // Créer une alerte si :
        // 1. Le tenant a le statut EN_RETARD ET a un reliquat
        // 2. OU le tenant n'a pas payé du tout ce mois (pas de paiement)
        if (reliquatReel > 0 && (tenant.statut === 'EN_RETARD' || tenant.payments.length === 0)) {
          // Calculer le nombre de jours de retard
          const joursDepuisSeuil = jourActuel - lateDayThreshold;
          
          // Déterminer l'urgence en fonction du nombre de jours de retard
          let urgence: 'faible' | 'moyenne' | 'haute' = 'moyenne';
          if (joursDepuisSeuil > 10) {
            urgence = 'haute';
          } else if (joursDepuisSeuil > 5) {
            urgence = 'moyenne';
          } else {
            urgence = 'faible';
          }
          
          // Utiliser la date du dernier paiement ou la date d'échéance (seuil de retard)
          const dernierPaiement = tenant.payments[0];
          const dateEcheance = new Date(maintenant.getFullYear(), maintenant.getMonth(), lateDayThreshold);
          const dateAlerte = dernierPaiement?.date || dateEcheance;
          
          // Créer le message de description
          const description = tenant.payments.length === 0
            ? `Le locataire ${tenant.nom} n'a pas encore payé son loyer de ${tenant.unit.prix.toLocaleString('fr-FR')} FCFA pour ce mois (${joursDepuisSeuil} jour${joursDepuisSeuil > 1 ? 's' : ''} de retard})`
            : `Le locataire ${tenant.nom} a un reliquat de ${reliquatReel.toLocaleString('fr-FR')} FCFA (${joursDepuisSeuil} jour${joursDepuisSeuil > 1 ? 's' : ''} de retard)`;
          
          alertes.push({
            id: `alerte-${tenant.id}`,
            type: 'facture',
            titre: `Paiement en retard - ${tenant.nom}`,
            description: description,
            date: dateAlerte.toISOString(),
            urgence: urgence,
          });
        }
      });
    }

    return NextResponse.json({
      revenusMensuels,
      revenusLoyers,
      revenusCautions,
      revenusCommission,
      impayes,
      tauxOccupation,
      transactions,
      alertes,
      lateTenantsCount,
      tauxRecouvrement,
      totalEncaisse,
      totalTheorique,
      isCollecteEnCours,
      lateDayThreshold,
      jourActuel,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des données du dashboard:', error);
    // Retourner des valeurs par défaut en cas d'erreur pour éviter de casser l'interface
    return NextResponse.json({
      revenusMensuels: 0,
      revenusLoyers: 0,
      revenusCautions: 0,
      revenusCommission: 0,
      impayes: 0,
      tauxOccupation: 0,
      transactions: [],
      alertes: [],
      lateTenantsCount: 0,
      tauxRecouvrement: 100,
      totalEncaisse: 0,
      totalTheorique: 0,
      isCollecteEnCours: true,
      lateDayThreshold: 5,
      jourActuel: new Date().getDate(),
      error: error instanceof Error ? error.message : 'Erreur lors de la récupération des données',
    }, { status: 500 });
  }
}

