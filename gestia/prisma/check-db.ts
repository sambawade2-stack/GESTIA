import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
});

async function checkDatabase() {
  try {
    console.log('🔍 Vérification de la connexion à la base de données...\n');

    // Test de connexion
    await prisma.$connect();
    console.log('✅ Connexion à la base de données réussie\n');

    // Compter les propriétés
    const propertiesCount = await prisma.property.count();
    console.log(`📊 Nombre de propriétés: ${propertiesCount}`);

    // Compter les unités
    const unitsCount = await prisma.unit.count();
    console.log(`📊 Nombre d'unités: ${unitsCount}`);

    // Compter les locataires
    const tenantsCount = await prisma.tenant.count();
    console.log(`📊 Nombre de locataires: ${tenantsCount}`);

    // Compter les paiements
    const paymentsCount = await prisma.payment.count();
    console.log(`📊 Nombre de paiements: ${paymentsCount}`);

    // Vérifier la configuration de l'agence
    const config = await prisma.agencyConfig.findFirst();
    console.log(`📊 Configuration de l'agence: ${config ? 'Existe' : 'Manquante'}`);

    // Afficher quelques exemples de données
    if (propertiesCount > 0) {
      console.log('\n📋 Exemples de propriétés:');
      const sampleProperties = await prisma.property.findMany({
        take: 3,
        select: {
          id: true,
          name: true,
          address: true,
          ownerName: true,
        },
      });
      sampleProperties.forEach((p) => {
        console.log(`  - ${p.name} (${p.address}) - Propriétaire: ${p.ownerName}`);
      });
    }

    if (tenantsCount > 0) {
      console.log('\n📋 Exemples de locataires:');
      const sampleTenants = await prisma.tenant.findMany({
        take: 3,
        select: {
          id: true,
          nom: true,
          telephone: true,
          statut: true,
        },
      });
      sampleTenants.forEach((t) => {
        console.log(`  - ${t.nom} (${t.telephone}) - Statut: ${t.statut}`);
      });
    }

    if (propertiesCount === 0 && unitsCount === 0 && tenantsCount === 0) {
      console.log('\n⚠️  La base de données est vide !');
      console.log('💡 Exécutez: npm run db:seed (ou npx prisma db seed) pour remplir la base de données');
    }

  } catch (error: any) {
    console.error('❌ Erreur lors de la vérification:', error);
    if (error.code === 'P1001') {
      console.error('\n🔴 Erreur de connexion à la base de données !');
      console.error('💡 Vérifiez que:');
      console.error('   1. La base de données PostgreSQL est démarrée');
      console.error('   2. La variable DATABASE_URL est correctement configurée dans .env');
      console.error('   3. Les migrations sont appliquées: npx prisma migrate deploy');
    }
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();
