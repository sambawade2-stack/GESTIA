'use server';

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, requireAuth } from '@/lib/server-auth';
import { hashPassword } from '@/lib/password-utils';
import type { UserRole } from '@prisma/client';

// Fonction pour obtenir ou créer la configuration de l'agence
async function getOrCreateAgencyConfig() {
  let config = await prisma.agencyConfig.findFirst();
  
  if (!config) {
    config = await prisma.agencyConfig.create({
      data: {
        agencyName: 'GESTIA', // Valeur par défaut
        lateDayThreshold: 5, // Valeur par défaut
        commissionRate: 10, // Valeur par défaut (10%)
      },
    });
  }
  
  return config;
}

// Server Action pour récupérer la configuration de l'agence
export async function getAgencyConfig() {
  try {
    const config = await getOrCreateAgencyConfig();
    return { success: true, config };
  } catch (error) {
    console.error('Erreur lors de la récupération de la configuration:', error);
    return { success: false, error: 'Erreur lors de la récupération de la configuration' };
  }
}

// Server Action pour mettre à jour le jour de retard
export async function updateLateDayThreshold(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est ADMIN
    await requireRole('ADMIN');

    const lateDayThreshold = parseInt(formData.get('lateDayThreshold') as string);

    if (isNaN(lateDayThreshold) || lateDayThreshold < 1 || lateDayThreshold > 28) {
      return { success: false, error: 'Le jour de retard doit être entre 1 et 28' };
    }

    // Obtenir ou créer la configuration
    const existingConfig = await prisma.agencyConfig.findFirst();
    
    if (existingConfig) {
      await prisma.agencyConfig.update({
        where: { id: existingConfig.id },
        data: { lateDayThreshold },
      });
    } else {
      await prisma.agencyConfig.create({
        data: { 
          agencyName: 'GESTIA',
          lateDayThreshold 
        },
      });
    }

    revalidatePath('/parametres');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/api/dashboard');
    revalidatePath('/api/agency-config');

    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du jour de retard:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la mise à jour du jour de retard' };
  }
}

// Server Action pour mettre à jour le nom de l'agence
export async function updateAgencyName(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est ADMIN
    await requireRole('ADMIN');

    const agencyName = (formData.get('agencyName') as string)?.trim();

    if (!agencyName || agencyName.length === 0) {
      return { success: false, error: 'Le nom de l\'agence est requis' };
    }

    if (agencyName.length > 100) {
      return { success: false, error: 'Le nom de l\'agence ne peut pas dépasser 100 caractères' };
    }

    // Obtenir ou créer la configuration
    const existingConfig = await prisma.agencyConfig.findFirst();
    
    if (existingConfig) {
      await prisma.agencyConfig.update({
        where: { id: existingConfig.id },
        data: { agencyName },
      });
    } else {
      await prisma.agencyConfig.create({
        data: { 
          agencyName,
          lateDayThreshold: 5,
        },
      });
    }

    revalidatePath('/parametres');
    revalidatePath('/');
    revalidatePath('/dashboard');
    
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du nom de l\'agence:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
    return { success: false, error: `Erreur lors de la mise à jour du nom de l'agence: ${errorMessage}` };
  }
}

// Server Action pour mettre à jour le taux de commission
export async function updateCommissionRate(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est ADMIN
    await requireRole('ADMIN');

    const commissionRate = parseFloat(formData.get('commissionRate') as string);

    if (isNaN(commissionRate) || commissionRate < 0 || commissionRate > 100) {
      return { success: false, error: 'Le taux de commission doit être entre 0 et 100' };
    }

    // Obtenir ou créer la configuration
    const existingConfig = await prisma.agencyConfig.findFirst();
    
    if (existingConfig) {
      await prisma.agencyConfig.update({
        where: { id: existingConfig.id },
        data: { commissionRate },
      });
    } else {
      await prisma.agencyConfig.create({
        data: { 
          agencyName: 'GESTIA',
          lateDayThreshold: 5,
          commissionRate 
        },
      });
    }

    revalidatePath('/parametres');
    revalidatePath('/');
    revalidatePath('/dashboard');

    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du taux de commission:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la mise à jour du taux de commission' };
  }
}
import { PaymentType, PaymentMode } from '@prisma/client';

// Type pour le statut du paiement (à utiliser jusqu'à ce que Prisma génère le type)
type PaymentStatus = 'PENDING' | 'PARTIAL' | 'PAID';

export async function createProperty(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    // 1. Extraction des données du formulaire
    const name = formData.get('name') as string;
    const address = formData.get('address') as string;
    const ownerName = formData.get('ownerName') as string;
    const ownerPhone = (formData.get('ownerPhone') as string)?.trim() || null;
    const imageUrl = formData.get('imageUrl') as string | null;
    const type = formData.get('type') as string | null;
  // Récupérer le taux de commission configuré
  const agencyConfig = await getOrCreateAgencyConfig();
  const commissionRate = agencyConfig.commissionRate || 10;

  if (!name || !address || !ownerName) {
    return { success: false, error: 'Le nom du bien, l\'adresse et le nom du propriétaire sont requis' };
  }

  try {
    // 2. Création dans la base de données PostgreSQL
    const property = await prisma.property.create({
      data: {
        name,
        address,
        ownerName,
        ownerPhone,
        imageUrl: imageUrl?.trim() || null,
        // On pourrait ajouter ici un champ commission si tu l'as mis dans ton schéma
      },
    });

    // Si un type est spécifié, créer une première unité avec ce type
    if (type && (type === 'MAISON' || type === 'IMMEUBLE' || type === 'MAGASIN' || type === 'CANTINE')) {
      await prisma.unit.create({
        data: {
          type: type as 'MAISON' | 'IMMEUBLE' | 'MAGASIN' | 'CANTINE',
          prix: 0, // Prix par défaut, à modifier plus tard
          parentPropertyId: property.id,
        },
      });
    }
  } catch (error) {
    console.error("Erreur lors de la création du bien:", error);
    return { success: false, error: "Erreur lors de l'enregistrement." };
  }

    // 3. Rafraîchir les données et rediriger
    revalidatePath('/parc-immobilier');
    revalidatePath('/biens');
    redirect('/parc-immobilier');
  } catch (error: any) {
    console.error("Erreur lors de la création du bien:", error);

    // Ne pas capturer les erreurs de redirection Next.js
    if (error?.digest?.includes('NEXT_REDIRECT')) {
      throw error;
    }

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: "Erreur lors de la création du bien" };
  }
}

export async function updateProperty(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const id = formData.get('id') as string;
    const nom = formData.get('nom') as string;
    const adresse = formData.get('adresse') as string;
    const ownerName = formData.get('ownerName') as string;
    const ownerPhone = formData.get('ownerPhone') as string | null;
    const imageUrl = formData.get('imageUrl') as string | null;
    const type = formData.get('type') as string | null;

    if (!id || !nom || !adresse || !ownerName) {
      return { success: false, error: 'Le nom du bien, l\'adresse et le nom du propriétaire sont requis' };
    }

    // Mettre à jour la propriété
    await prisma.property.update({
      where: { id },
      data: {
        name: nom.trim(),
        address: adresse.trim(),
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone?.trim() || null,
        imageUrl: imageUrl?.trim() || null,
      },
    });

    // Si un type est spécifié et qu'il y a des unités, mettre à jour le type de la première unité
    if (type && (type === 'MAISON' || type === 'IMMEUBLE' || type === 'MAGASIN' || type === 'CANTINE')) {
      const property = await prisma.property.findUnique({
        where: { id },
        include: { units: true },
      });

      if (property && property.units.length > 0) {
        // Mettre à jour le type de la première unité
        await prisma.unit.update({
          where: { id: property.units[0].id },
          data: {
            type: type as 'MAISON' | 'IMMEUBLE' | 'MAGASIN' | 'CANTINE',
          },
        });
      } else if (property && property.units.length === 0) {
        // Créer une première unité si aucune n'existe
        await prisma.unit.create({
          data: {
            type: type as 'MAISON' | 'IMMEUBLE' | 'MAGASIN' | 'CANTINE',
            prix: 0,
            parentPropertyId: id,
          },
        });
      }
    }

    revalidatePath('/biens');
    revalidatePath('/parc-immobilier');
    revalidatePath(`/biens/${id}`);
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/api/properties');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la modification de la propriété:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la modification du bien' };
  }
}

export async function deleteProperty(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const id = formData.get('id') as string;

    if (!id) {
      return { success: false, error: 'ID du bien requis' };
    }

    // Supprimer la propriété (les unités et paiements seront supprimés en cascade)
    await prisma.property.delete({
      where: { id },
    });

    revalidatePath('/biens');
    revalidatePath('/parc-immobilier');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/api/properties');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la suppression de la propriété:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la suppression du bien' };
  }
}

export async function createTenant(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const nom = formData.get('nom') as string;
    const email = formData.get('email') as string;
    const telephone = formData.get('telephone') as string;
    const cni = formData.get('cni') as string | null;
    const bienId = formData.get('bienId') as string;
    const sousUniteId = formData.get('sousUniteId') as string | null;
    const dateEntreeStr = formData.get('dateEntree') as string;
    const dateEntree = dateEntreeStr ? new Date(dateEntreeStr) : new Date();
    const loyerStr = formData.get('loyer') as string | null;
    const loyer = loyerStr ? parseFloat(loyerStr) : null;
    const cautionStr = formData.get('caution') as string | null;
    const caution = cautionStr ? parseFloat(cautionStr) : null;
    const statut = formData.get('statut') as string;
    const inclureFraisAgence = formData.get('inclureFraisAgence') === 'true';
    const encaisserLoyer = formData.get('encaisserLoyer') === 'true'; // Nouveau: encaisser loyer du mois en cours

    // Validation
    if (!nom || !nom.trim()) {
      return { success: false, error: 'Le nom est requis' };
    }

    if (!telephone || !telephone.trim()) {
      return { success: false, error: 'Le téléphone est requis' };
    }

    if (!bienId) {
      return { success: false, error: 'Veuillez sélectionner un bien' };
    }

    if (!dateEntreeStr) {
      return { success: false, error: 'La date d\'entrée est requise' };
    }

    // Déterminer l'unité à associer
    let unitId: string | null = null;
    let finalLoyer: number = 0;

    if (sousUniteId) {
      // Si une sous-unité est sélectionnée, l'utiliser
      unitId = sousUniteId;
      
      // Vérifier que l'unité existe et est disponible
      const unit = await prisma.unit.findUnique({
        where: { id: sousUniteId },
        include: { tenant: true },
      });

      if (!unit) {
        return { success: false, error: 'Unité non trouvée' };
      }

      if (unit.tenant) {
        return { success: false, error: 'Cette unité est déjà occupée' };
      }

      // Utiliser le prix de l'unité comme loyer (priorité au prix de l'unité)
      finalLoyer = unit.prix || 0;
      
      // Si un loyer est fourni et différent, mettre à jour le prix de l'unité
      if (loyer && loyer > 0 && loyer !== unit.prix) {
        await prisma.unit.update({
          where: { id: sousUniteId },
          data: { prix: loyer },
        });
        finalLoyer = loyer;
      }
    } else {
      // Si aucune sous-unité n'est sélectionnée, trouver ou créer une unité pour ce bien
      const property = await prisma.property.findUnique({
        where: { id: bienId },
        include: { 
          units: {
            include: {
              tenant: true,
            },
          },
        },
      });

      if (!property) {
        return { success: false, error: 'Bien non trouvé' };
      }

      // Chercher une unité vacante pour ce bien
      const unitVacante = property.units.find((u) => !u.tenant);

      if (unitVacante) {
        unitId = unitVacante.id;
        finalLoyer = unitVacante.prix || 0;
        
        // Mettre à jour le prix si fourni et différent
        if (loyer && loyer > 0 && loyer !== unitVacante.prix) {
          await prisma.unit.update({
            where: { id: unitVacante.id },
            data: { prix: loyer },
          });
          finalLoyer = loyer;
        }
      } else {
        // Créer une nouvelle unité pour ce bien
        const nouvelleUnite = await prisma.unit.create({
          data: {
            type: 'APPARTEMENT', // Type par défaut
            prix: loyer || 0,
            parentPropertyId: bienId,
          },
        });
        unitId = nouvelleUnite.id;
        finalLoyer = loyer || 0;
      }
    }

    if (!unitId) {
      return { success: false, error: 'Impossible de déterminer l\'unité à associer' };
    }

    // Mapper le statut
    const tenantStatutMap: Record<string, 'ACTIF' | 'EN_RETARD' | 'PREAVIS' | 'INACTIF'> = {
      'actif': 'ACTIF',
      'en_retard': 'EN_RETARD',
      'préavis': 'PREAVIS',
    };

    // Créer le locataire avec les informations de caution si fournies
    const tenant = await prisma.tenant.create({
      data: {
        nom: nom.trim(),
        telephone: telephone.trim(),
        email: email?.trim() || null,
        cni: cni?.trim() || null,
        dateEntree: dateEntree,
        statut: tenantStatutMap[statut] || 'ACTIF',
        unitId: unitId,
        cautionPayee: caution !== null && caution > 0,
        montantCaution: caution && caution > 0 ? caution : null,
      },
    });

    // Si une caution est fournie, créer un paiement de caution
    if (caution && caution > 0) {
      try {
        // Générer un numéro de facture unique
        const year = new Date().getFullYear();
        const result = await prisma.$queryRaw<Array<{ invoiceNumber: string | null }>>`
          SELECT "invoiceNumber" 
          FROM payments 
          WHERE "invoiceNumber" IS NOT NULL 
            AND "invoiceNumber" LIKE ${`FAC-${year}-%`}
          ORDER BY "createdAt" DESC 
          LIMIT 1
        `;

        let nextNumber = 1;
        if (result.length > 0 && result[0].invoiceNumber) {
          const match = result[0].invoiceNumber.match(/-(\d+)$/);
          if (match) {
            nextNumber = parseInt(match[1], 10) + 1;
          }
        }
        const invoiceNumber = `FAC-${year}-${nextNumber.toString().padStart(3, '0')}`;

        // Créer le paiement de caution
        await prisma.payment.create({
          data: {
            unitId: unitId,
            tenantId: tenant.id,
            montantVerse: caution,
            date: dateEntree || new Date(),
            type: 'CAUTION',
            reliquat: 0,
            modePaiement: 'ESPECES',
            note: 'Caution versée lors de l\'installation',
            agencyFees: 0, // Pas de frais d'agence sur la caution
            netToOwner: caution,
            status: 'PAID',
            invoiceNumber: invoiceNumber,
          } as any,
        });
      } catch (paymentError: any) {
        console.error('Erreur lors de la création du paiement de caution:', paymentError);
        // Ne pas faire échouer la création du tenant si le paiement échoue
        // On continue quand même
      }
    }

    // Si "Inclure frais d'agence" est coché, créer automatiquement un paiement initial de loyer
    if (inclureFraisAgence && finalLoyer && finalLoyer > 0) {
      // Récupérer le taux de commission configuré
      const agencyConfig = await getOrCreateAgencyConfig();
      const commissionRate = (agencyConfig.commissionRate || 10) / 100; // Convertir le pourcentage en décimal
      const agencyFees = finalLoyer * commissionRate;
      const montantTotal = finalLoyer + agencyFees;
      const netToOwner = finalLoyer; // Le propriétaire reçoit le loyer, l'agence garde les frais

      // Générer un numéro de facture unique (même logique que dans createPayment)
      const year = new Date().getFullYear();
      const result = await prisma.$queryRaw<Array<{ invoiceNumber: string | null }>>`
        SELECT "invoiceNumber" 
        FROM payments 
        WHERE "invoiceNumber" IS NOT NULL 
          AND "invoiceNumber" LIKE ${`FAC-${year}-%`}
        ORDER BY "createdAt" DESC 
        LIMIT 1
      `;

      let nextNumber = 1;
      if (result.length > 0 && result[0].invoiceNumber) {
        const match = result[0].invoiceNumber.match(/-(\d+)$/);
        if (match) {
          nextNumber = parseInt(match[1], 10) + 1;
        }
      }
      const invoiceNumber = `FAC-${year}-${nextNumber.toString().padStart(3, '0')}`;

      // Créer le paiement initial avec les frais d'agence
      try {
        await prisma.payment.create({
          data: {
            unitId: unitId,
            tenantId: tenant.id,
            montantVerse: montantTotal,
            date: dateEntree || new Date(),
            type: 'LOYER',
            reliquat: 0, // Paiement complet du premier mois
            modePaiement: 'ESPECES', // Par défaut
            note: `Premier versement incluant les frais d'agence (${agencyConfig.commissionRate || 10}%)`,
            agencyFees: agencyFees,
            netToOwner: netToOwner,
            status: 'PAID',
            invoiceNumber: invoiceNumber,
          } as any,
        });
      } catch (paymentError: any) {
        console.error('Erreur lors de la création du paiement de loyer:', paymentError);
        // Ne pas faire échouer la création du tenant si le paiement échoue
        // On continue quand même
      }
    }

    // NOUVEAU: Si encaisserLoyer est coché (et pas déjà encaissé via frais d'agence)
    // Créer un paiement de loyer du mois en cours sans frais d'agence
    if (encaisserLoyer && !inclureFraisAgence && finalLoyer && finalLoyer > 0) {
      try {
        // Générer un numéro de facture unique
        const year = new Date().getFullYear();
        const result = await prisma.$queryRaw<Array<{ invoiceNumber: string | null }>>`
          SELECT "invoiceNumber"
          FROM payments
          WHERE "invoiceNumber" IS NOT NULL
            AND "invoiceNumber" LIKE ${`FAC-${year}-%`}
          ORDER BY "createdAt" DESC
          LIMIT 1
        `;

        let nextNumber = 1;
        if (result.length > 0 && result[0].invoiceNumber) {
          const match = result[0].invoiceNumber.match(/-(\d+)$/);
          if (match) {
            nextNumber = parseInt(match[1], 10) + 1;
          }
        }
        const invoiceNumber = `FAC-${year}-${nextNumber.toString().padStart(3, '0')}`;

        // Créer le paiement de loyer du mois en cours (sans frais d'agence)
        await prisma.payment.create({
          data: {
            unitId: unitId,
            tenantId: tenant.id,
            montantVerse: finalLoyer,
            date: dateEntree || new Date(),
            type: 'LOYER',
            reliquat: 0, // Paiement complet du mois en cours
            modePaiement: 'ESPECES', // Par défaut
            note: 'Loyer du mois en cours encaissé à l\'installation',
            agencyFees: 0, // Pas de frais d'agence
            netToOwner: finalLoyer,
            status: 'PAID',
            invoiceNumber: invoiceNumber,
          } as any,
        });
      } catch (paymentError: any) {
        console.error('Erreur lors de la création du paiement de loyer du mois en cours:', paymentError);
        // Ne pas faire échouer la création du tenant si le paiement échoue
      }
    }

    revalidatePath('/occupants');
    revalidatePath('/biens');
    revalidatePath('/finances');
    revalidatePath('/');
    revalidatePath('/dashboard');
    return { success: true, tenantId: tenant.id };
  } catch (error: any) {
    console.error('Erreur lors de la création du locataire:', error);
    console.error('Détails de l\'erreur:', {
      code: error?.code,
      message: error?.message,
      meta: error?.meta,
      stack: error?.stack,
    });

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    // Retourner un message d'erreur plus détaillé
    let errorMessage = 'Erreur lors de la création de l\'occupant';

    if (error?.code === 'P2002') {
      // Vérifier si c'est une erreur de CNI dupliqué
      if (error?.meta?.target?.includes('cni')) {
        errorMessage = 'Un occupant avec ce numéro CNI existe déjà';
      } else {
        errorMessage = 'Un occupant avec ces informations existe déjà';
      }
    } else if (error?.code === 'P2003') {
      errorMessage = 'Référence invalide. Vérifiez que le bien et la sous-unité existent.';
    } else if (error?.code === 'P2011') {
      errorMessage = 'Une contrainte de validation a échoué. Vérifiez les données saisies.';
    } else if (error?.message) {
      errorMessage = error.message;
    }
    
    return { success: false, error: errorMessage };
  }
}

export async function updateTenant(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const tenantId = formData.get('tenantId') as string;
    const nom = formData.get('nom') as string;
    const email = formData.get('email') as string;
    const telephone = formData.get('telephone') as string;
    const cni = formData.get('cni') as string | null;
    const newStatus = formData.get('status') as string | null;

    if (!tenantId) {
      return { success: false, error: 'ID du locataire requis' };
    }

    // Préparer les données de mise à jour
    const updateData: any = {};

    if (nom && nom.trim()) {
      updateData.nom = nom.trim();
    }

    if (email !== null) {
      updateData.email = email?.trim() || null;
    }

    if (telephone && telephone.trim()) {
      updateData.telephone = telephone.trim();
    }

    if (cni !== null) {
      updateData.cni = cni?.trim() || null;
    }

    if (newStatus) {
      // Mapper le statut
      const tenantStatutMap: Record<string, 'ACTIF' | 'EN_RETARD' | 'PREAVIS' | 'INACTIF'> = {
        'actif': 'ACTIF',
        'en_retard': 'EN_RETARD',
        'préavis': 'PREAVIS',
        'inactif': 'INACTIF',
      };
      updateData.statut = tenantStatutMap[newStatus.toLowerCase()] || 'ACTIF';
    }

    await prisma.tenant.update({
      where: { id: tenantId },
      data: updateData,
    });

    revalidatePath('/occupants');
    revalidatePath('/biens');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/finances');
    revalidatePath('/impayes');
    revalidatePath('/api/dashboard');
    revalidatePath('/api/finances/stats');
    revalidatePath('/api/impayes');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du locataire:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    // Gérer les erreurs spécifiques
    if (error?.code === 'P2002') {
      return { success: false, error: 'Un occupant avec ce numéro CNI existe déjà' };
    }

    return { success: false, error: 'Erreur lors de la mise à jour du locataire' };
  }
}

export async function updateTenantStatus(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const tenantId = formData.get('tenantId') as string;
    const newStatus = formData.get('status') as string;

    if (!tenantId || !newStatus) {
      return { success: false, error: 'ID du locataire et statut requis' };
    }

    // Mapper le statut
    const tenantStatutMap: Record<string, 'ACTIF' | 'EN_RETARD' | 'PREAVIS' | 'INACTIF'> = {
      'actif': 'ACTIF',
      'en_retard': 'EN_RETARD',
      'préavis': 'PREAVIS',
      'inactif': 'INACTIF',
    };

    const mappedStatus = tenantStatutMap[newStatus.toLowerCase()] || 'ACTIF';

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { statut: mappedStatus },
    });

    revalidatePath('/occupants');
    revalidatePath('/biens');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/finances');
    revalidatePath('/impayes');
    revalidatePath('/api/dashboard');
    revalidatePath('/api/finances/stats');
    revalidatePath('/api/impayes');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du statut:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la mise à jour du statut' };
  }
}

export async function deleteTenant(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const tenantId = formData.get('tenantId') as string;

    if (!tenantId) {
      return { success: false, error: 'ID du locataire requis' };
    }

    // Supprimer le locataire (les paiements seront supprimés en cascade si configuré)
    await prisma.tenant.delete({
      where: { id: tenantId },
    });

    revalidatePath('/occupants');
    revalidatePath('/biens');
    revalidatePath('/parc-immobilier');
    revalidatePath('/finances');
    revalidatePath('/impayes');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/api/dashboard');
    revalidatePath('/api/finances/stats');
    revalidatePath('/api/impayes');
    revalidatePath('/api/occupants/stats');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la suppression du locataire:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la suppression de l\'occupant' };
  }
}

export async function createUnit(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    const parentPropertyId = formData.get('parentId') as string;
    const type = formData.get('type') as string;
    const nom = formData.get('nom') as string;
    const loyer = parseFloat(formData.get('loyer') as string);
    const surface = formData.get('surface') ? parseFloat(formData.get('surface') as string) : null;
    const numeroCompteur = formData.get('compteurElectrique') as string | null;
    const dejaOccupe = formData.get('dejaOccupe') === 'true';
    const occupantNom = formData.get('occupantNom') as string | null;
    const dateEntree = formData.get('dateEntree') ? new Date(formData.get('dateEntree') as string) : null;
    const statut = formData.get('statut') as string;

    // Validation
    if (!parentPropertyId) {
      return { success: false, error: 'Veuillez sélectionner un bien parent' };
    }

    if (!nom || !type) {
      return { success: false, error: 'Le nom et le type sont requis' };
    }

    if (isNaN(loyer) || loyer <= 0) {
      return { success: false, error: 'Le loyer doit être supérieur à 0' };
    }

    // Mapper le type vers l'enum Prisma
    const unitTypeMap: Record<string, 'CHAMBRE' | 'STUDIO' | 'APPARTEMENT' | 'MAGASIN' | 'CANTINE' | 'MAISON' | 'IMMEUBLE'> = {
      'chambre': 'CHAMBRE',
      'studio': 'STUDIO',
      'appartement': 'APPARTEMENT',
      'magasin': 'MAGASIN',
      'cantine': 'CANTINE',
      'maison': 'MAISON',
      'immeuble': 'IMMEUBLE',
    };

    const unitType = unitTypeMap[type.toLowerCase()] || 'APPARTEMENT';

    // Créer l'unité d'abord
    const unit = await prisma.unit.create({
      data: {
        type: unitType,
        prix: loyer,
        surface: surface,
        numeroCompteur: numeroCompteur?.trim() || null,
        parentPropertyId: parentPropertyId,
      },
    });

    // Si l'unité est déjà occupée, créer aussi le locataire et le connecter à l'unité
    if (dejaOccupe && occupantNom && dateEntree) {
      const tenantStatutMap: Record<string, 'ACTIF' | 'EN_RETARD' | 'PREAVIS' | 'INACTIF'> = {
        'régulier': 'ACTIF',
        'en_retard': 'EN_RETARD',
        'préavis': 'PREAVIS',
      };

      await prisma.tenant.create({
        data: {
          nom: occupantNom.trim(),
          telephone: formData.get('telephone') as string || '',
          email: formData.get('email') as string || null,
          dateEntree: dateEntree,
          statut: tenantStatutMap[statut] || 'ACTIF',
          unitId: unit.id,
        },
      });
    }

    revalidatePath('/biens');
    revalidatePath('/parc-immobilier');
    revalidatePath('/');
    revalidatePath('/dashboard');
    revalidatePath('/api/properties');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la création de l\'unité:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la création de la sous-unité' };
  }
}

export async function createPayment(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est authentifié
    await requireAuth();

    const unitId = formData.get('unitId') as string;
    const amountPaidStr = formData.get('montantVerse') as string || formData.get('amount') as string;
    const amountPaid = parseFloat(amountPaidStr);
    const type = formData.get('type') as PaymentType; // "LOYER" ou "CAUTION"
    const modePaiement = (formData.get('modePaiement') as PaymentMode) || 'ESPECES';
    const note = formData.get('note') as string | null;
    const tenantId = formData.get('tenantId') as string | null;
    const dateStr = formData.get('date') as string | null;
    const paymentDate = dateStr ? new Date(dateStr) : new Date();

    // Validation des données
    if (!unitId) {
      throw new Error("Veuillez sélectionner une unité");
    }

    if (isNaN(amountPaid) || amountPaid <= 0) {
      throw new Error("Le montant doit être un nombre positif");
    }

    if (!type || (type !== 'LOYER' && type !== 'CAUTION')) {
      throw new Error("Veuillez sélectionner un type de paiement valide");
    }

    // 1. Récupérer l'unité pour connaître le prix du loyer attendu
    const unit = await prisma.unit.findUnique({
      where: { id: unitId },
      include: {
        tenant: true,
      }
    });

    if (!unit) throw new Error("Unité non trouvée");

  // Déterminer le tenantId
  let finalTenantId = tenantId;
  if (!finalTenantId) {
    if (!unit.tenant) {
      throw new Error('Aucun locataire associé à cette unité');
    }
    finalTenantId = unit.tenant.id;
  }

  // 2. Calcul du reliquat
  // Pour le loyer : reliquat = loyer mensuel - montant versé
  // Pour la caution : reliquat = 0 (car c'est un dépôt)
  let remainder = 0;
  if (type === 'LOYER') {
    // Récupérer tous les paiements de loyer pour cette unité ce mois-ci
    const maintenant = new Date();
    const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0);

    const paiementsMois = await prisma.payment.findMany({
      where: {
        unitId: unitId,
        type: 'LOYER',
        date: {
          gte: debutMois,
          lte: finMois,
        },
      },
    });

    // Calculer le total déjà versé ce mois (avant ce nouveau paiement)
    const totalVerseMois = paiementsMois.reduce((sum, p) => sum + p.montantVerse, 0);
    
    // Le reliquat est le loyer mensuel moins le total versé (y compris ce nouveau paiement)
    remainder = Math.max(0, unit.prix - (totalVerseMois + amountPaid));
  }

  // 3. Calcul de la commission et du montant net pour le propriétaire
  // Récupérer le taux de commission configuré
  const agencyConfig = await getOrCreateAgencyConfig();
  const commissionRate = (agencyConfig.commissionRate || 10) / 100; // Convertir le pourcentage en décimal
  const agencyFees = amountPaid * commissionRate;
  const netToOwner = amountPaid - agencyFees;

  // 4. Déterminer le statut du paiement
  let paymentStatus: PaymentStatus = 'PAID';
  if (type === 'LOYER') {
    if (remainder > 0) {
      paymentStatus = 'PARTIAL'; // Paiement partiel si reliquat > 0
    } else {
      paymentStatus = 'PAID'; // Paiement complet
    }
  } else {
    paymentStatus = 'PAID'; // Les cautions sont toujours considérées comme payées
  }

  // 5. Générer un numéro de facture unique
  const year = new Date().getFullYear();
  
  // Utiliser une requête SQL brute pour récupérer le dernier numéro de facture
  const result = await prisma.$queryRaw<Array<{ invoiceNumber: string | null }>>`
    SELECT "invoiceNumber" 
    FROM payments 
    WHERE "invoiceNumber" IS NOT NULL 
      AND "invoiceNumber" LIKE ${`FAC-${year}-%`}
    ORDER BY "createdAt" DESC 
    LIMIT 1
  `;

  let nextNumber = 1;
  if (result.length > 0 && result[0].invoiceNumber) {
    // Extraire le numéro de la dernière facture (ex: FAC-2024-001 -> 1)
    const match = result[0].invoiceNumber.match(/-(\d+)$/);
    if (match) {
      nextNumber = parseInt(match[1], 10) + 1;
    }
  }

  // Formater avec 3 chiffres (001, 002, etc.)
  const invoiceNumber = `FAC-${year}-${nextNumber.toString().padStart(3, '0')}`;

  // 6. Enregistrement du paiement avec les nouveaux champs
  await prisma.payment.create({
    data: {
      unitId,
      tenantId: finalTenantId,
      montantVerse: amountPaid,
      date: paymentDate,
      type: type,
      reliquat: remainder,
      modePaiement: modePaiement,
      note: note || null,
      agencyFees: agencyFees,
      netToOwner: netToOwner,
      status: paymentStatus,
      invoiceNumber: invoiceNumber,
    } as any
  });

  // 4. Vérifier si c'est le premier paiement de loyer pour cette unité
  const nombrePaiementsAvant = await prisma.payment.count({
    where: {
      unitId: unitId,
      type: 'LOYER',
    },
  });
  const estPremierPaiement = nombrePaiementsAvant === 0;

  // Mettre à jour le statut du tenant si c'est le premier paiement
  if (type === 'LOYER' && estPremierPaiement && unit.tenant) {
    await prisma.tenant.update({
      where: { id: finalTenantId },
      data: {
        statut: 'ACTIF',
        dateEntree: unit.tenant.dateEntree || new Date(),
      },
    });
  }

  // Si c'est un paiement de caution, mettre à jour le statut de caution du tenant
  if (type === 'CAUTION' && unit.tenant) {
    await prisma.tenant.update({
      where: { id: finalTenantId },
      data: {
        cautionPayee: true,
        montantCaution: amountPaid,
      },
    });
  }

    // 5. Rafraîchir toutes les pages concernées pour synchroniser les données
    revalidatePath('/');
    revalidatePath('/finances');
    revalidatePath('/impayes');
    revalidatePath('/dashboard');
    revalidatePath('/api/finances/stats');
    revalidatePath('/api/impayes');
  } catch (error: any) {
    console.error('Erreur lors de la création du paiement:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      throw new Error(error.message);
    }

    throw error; // Re-lancer l'erreur pour que le composant puisse la capturer
  }
}

export async function updatePaymentStatus(paymentId: string, status: 'PAID' | 'PARTIAL' | 'PENDING') {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    await prisma.payment.update({
      where: { id: paymentId },
      data: { status } as any,
    });

    // Revalider toutes les pages concernées
    revalidatePath('/');
    revalidatePath('/finances');
    revalidatePath('/impayes');
    revalidatePath('/dashboard');
    revalidatePath('/api/finances/stats');
    revalidatePath('/api/impayes');
    revalidatePath(`/finances/${paymentId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du statut:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      throw new Error(error.message);
    }

    throw error;
  }
}

export async function deletePayment(paymentId: string) {
  try {
    // Vérifier que l'utilisateur est MANAGER ou ADMIN
    await requireRole('MANAGER');

    await prisma.payment.delete({
      where: { id: paymentId },
    });

    // Revalider toutes les pages concernées
    revalidatePath('/');
    revalidatePath('/finances');
    revalidatePath('/impayes');
    revalidatePath('/dashboard');
    revalidatePath('/api/finances/stats');
    revalidatePath('/api/impayes');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la suppression du paiement:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      throw new Error(error.message);
    }

    throw error;
  }
}

// ============================================
// GESTION DES UTILISATEURS (SÉCURISÉE)
// ============================================

// Créer un utilisateur (ADMIN uniquement)
export async function createUser(formData: FormData) {
  try {
    // Vérifier que l'utilisateur est ADMIN
    await requireRole('ADMIN');

    const email = (formData.get('email') as string)?.trim().toLowerCase();
    const nom = (formData.get('nom') as string)?.trim();
    const prenom = (formData.get('prenom') as string)?.trim() || null;
    const telephone = (formData.get('telephone') as string)?.trim() || null;
    const password = formData.get('password') as string;
    const role = (formData.get('role') as UserRole) || 'USER';

    // Validation
    if (!email || !nom || !password) {
      return { success: false, error: 'Email, nom et mot de passe sont requis' };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: 'Format d\'email invalide' };
    }

    if (password.length < 8) {
      return { success: false, error: 'Le mot de passe doit contenir au moins 8 caractères' };
    }

    // Vérifier si l'email existe déjà
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { success: false, error: 'Un utilisateur avec cet email existe déjà' };
    }

    // Hasher le mot de passe
    const hashedPassword = await hashPassword(password);

    // Créer l'utilisateur
    await prisma.user.create({
      data: {
        email,
        nom,
        prenom,
        telephone,
        password: hashedPassword,
        role,
        isActive: true,
      },
    });

    revalidatePath('/parametres');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la création de l\'utilisateur:', error);

    // Gérer les erreurs d'authentification
    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    if (error?.code === 'P2002') {
      return { success: false, error: 'Un utilisateur avec cet email existe déjà' };
    }

    return { success: false, error: 'Erreur lors de la création de l\'utilisateur' };
  }
}

// Récupérer tous les utilisateurs (ADMIN uniquement)
export async function getUsers() {
  try {
    // Vérifier que l'utilisateur est ADMIN
    await requireRole('ADMIN');

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        telephone: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { success: true, users };
  } catch (error: any) {
    console.error('Erreur lors de la récupération des utilisateurs:', error);

    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la récupération des utilisateurs' };
  }
}

// Mettre à jour un utilisateur (ADMIN uniquement)
export async function updateUser(formData: FormData) {
  try {
    await requireRole('ADMIN');

    const userId = formData.get('userId') as string;
    const nom = (formData.get('nom') as string)?.trim();
    const prenom = (formData.get('prenom') as string)?.trim() || null;
    const telephone = (formData.get('telephone') as string)?.trim() || null;
    const role = formData.get('role') as UserRole;
    const isActive = formData.get('isActive') === 'true';

    if (!userId) {
      return { success: false, error: 'ID utilisateur requis' };
    }

    const updateData: any = {};

    if (nom) updateData.nom = nom;
    if (prenom !== undefined) updateData.prenom = prenom;
    if (telephone !== undefined) updateData.telephone = telephone;
    if (role) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    revalidatePath('/parametres');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de l\'utilisateur:', error);

    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la mise à jour de l\'utilisateur' };
  }
}

// Changer le mot de passe d'un utilisateur (ADMIN uniquement)
export async function changeUserPassword(formData: FormData) {
  try {
    await requireRole('ADMIN');

    const userId = formData.get('userId') as string;
    const newPassword = formData.get('newPassword') as string;

    if (!userId || !newPassword) {
      return { success: false, error: 'ID utilisateur et nouveau mot de passe requis' };
    }

    if (newPassword.length < 8) {
      return { success: false, error: 'Le mot de passe doit contenir au moins 8 caractères' };
    }

    const hashedPassword = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    revalidatePath('/parametres');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors du changement de mot de passe:', error);

    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors du changement de mot de passe' };
  }
}

// Désactiver/Activer un utilisateur (ADMIN uniquement)
export async function toggleUserStatus(formData: FormData) {
  try {
    await requireRole('ADMIN');

    const userId = formData.get('userId') as string;
    const isActive = formData.get('isActive') === 'true';

    if (!userId) {
      return { success: false, error: 'ID utilisateur requis' };
    }

    await prisma.user.update({
      where: { id: userId },
      data: { isActive },
    });

    revalidatePath('/parametres');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors du changement de statut:', error);

    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors du changement de statut' };
  }
}

// Supprimer un utilisateur (ADMIN uniquement)
export async function deleteUser(formData: FormData) {
  try {
    await requireRole('ADMIN');

    const userId = formData.get('userId') as string;

    if (!userId) {
      return { success: false, error: 'ID utilisateur requis' };
    }

    // Vérifier qu'il reste au moins un admin actif
    const activeAdmins = await prisma.user.count({
      where: {
        role: 'ADMIN',
        isActive: true,
        id: { not: userId },
      },
    });

    const userToDelete = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, isActive: true },
    });

    if (userToDelete?.role === 'ADMIN' && userToDelete.isActive && activeAdmins === 0) {
      return {
        success: false,
        error: 'Impossible de supprimer le dernier administrateur actif',
      };
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    revalidatePath('/parametres');
    return { success: true };
  } catch (error: any) {
    console.error('Erreur lors de la suppression de l\'utilisateur:', error);

    if (error.message === 'Non authentifié' || error.message?.includes('Permission refusée')) {
      return { success: false, error: error.message };
    }

    return { success: false, error: 'Erreur lors de la suppression de l\'utilisateur' };
  }
}
