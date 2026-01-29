import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const maintenant = new Date();
    const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0, 23, 59, 59);

    // Récupérer tous les tenants actifs avec leurs unités et propriétés
    const tenants = await prisma.tenant.findMany({
      where: {
        statut: {
          in: ['ACTIF', 'EN_RETARD'],
        },
      },
      include: {
        unit: {
          include: {
            parentProperty: true,
            payments: {
              where: {
                type: 'LOYER',
                date: {
                  gte: debutMois,
                  lte: finMois,
                },
              },
            },
          },
        },
      },
    });

    // Filtrer les tenants qui n'ont pas payé le mois en cours
    const retardataires = tenants
      .filter((tenant) => {
        if (!tenant.unit) return false;
        
        // Vérifier s'il y a un paiement de loyer pour ce mois
        const paiementsMois = tenant.unit.payments;
        
        // Si aucun paiement ce mois, c'est un retardataire
        return paiementsMois.length === 0;
      })
      .map((tenant) => {
        const unit = tenant.unit!;
        const property = unit.parentProperty;
        
        // Obtenir le nom du mois en français
        const moisActuel = maintenant.toLocaleDateString('fr-FR', { 
          month: 'long', 
          year: 'numeric' 
        });
        
        // Nettoyer le numéro de téléphone
        const telephone = tenant.telephone.replace(/\D/g, '');
        
        return {
          id: tenant.id,
          nom: tenant.nom,
          telephone: telephone,
          bienNom: property.name, // Nom de la propriété depuis Prisma
          uniteNom: unit.type,
          loyerMensuel: unit.prix,
          mois: moisActuel,
        };
      });

    return NextResponse.json({
      retardataires,
      total: retardataires.length,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des retardataires:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des données' },
      { status: 500 }
    );
  }
}

