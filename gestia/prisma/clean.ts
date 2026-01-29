import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanDatabase() {
  console.log('🧹 Début du nettoyage de la base de données...');

  try {
    // Supprimer toutes les données dans l'ordre inverse des dépendances
    await prisma.payment.deleteMany();
    console.log('✅ Paiements supprimés');

    await prisma.tenant.deleteMany();
    console.log('✅ Locataires supprimés');

    await prisma.unit.deleteMany();
    console.log('✅ Unités supprimées');

    await prisma.property.deleteMany();
    console.log('✅ Propriétés supprimées');

    // Optionnel : supprimer aussi la configuration de l'agence
    // Décommentez les lignes suivantes si vous voulez aussi supprimer la configuration
    // await prisma.agencyConfig.deleteMany();
    // console.log('✅ Configuration de l\'agence supprimée');

    console.log('🎉 Nettoyage terminé avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanDatabase();

