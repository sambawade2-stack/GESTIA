import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearDatabase() {
  console.log('🧹 Début du nettoyage complet de la base de données...');
  console.log('⚠️  ATTENTION : Toutes les données vont être supprimées !\n');

  try {
    // Supprimer toutes les données dans l'ordre des dépendances
    // Ordre important : d'abord les tables enfants, puis les tables parentes
    console.log('🗑️  Suppression des données...\n');
    
    // Supprimer les paiements (dépend de Unit et Tenant)
    const paymentsDeleted = await prisma.payment.deleteMany();
    console.log(`   ✓ ${paymentsDeleted.count} paiement(s) supprimé(s)`);
    
    // Supprimer les locataires (dépend de Unit)
    const tenantsDeleted = await prisma.tenant.deleteMany();
    console.log(`   ✓ ${tenantsDeleted.count} locataire(s) supprimé(s)`);
    
    // Supprimer les unités (dépend de Property)
    const unitsDeleted = await prisma.unit.deleteMany();
    console.log(`   ✓ ${unitsDeleted.count} unité(s) supprimée(s)`);
    
    // Supprimer les propriétés
    const propertiesDeleted = await prisma.property.deleteMany();
    console.log(`   ✓ ${propertiesDeleted.count} propriété(s) supprimée(s)`);
    
    // Supprimer la configuration de l'agence (optionnel)
    const configDeleted = await prisma.agencyConfig.deleteMany();
    console.log(`   ✓ ${configDeleted.count} configuration(s) supprimée(s)`);
    
    console.log('\n✅ Données supprimées avec succès !\n');

    // Réinitialiser les séquences (pour PostgreSQL)
    console.log('🔄 Réinitialisation des séquences...');
    try {
      await prisma.$executeRawUnsafe(`
        DO $$ 
        DECLARE
            r RECORD;
        BEGIN
            FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') 
            LOOP
                EXECUTE 'ALTER SEQUENCE IF EXISTS ' || quote_ident(r.tablename) || '_id_seq RESTART WITH 1';
            EXCEPTION
                WHEN OTHERS THEN NULL;
            END LOOP;
        END $$;
      `);
      console.log('✅ Séquences réinitialisées\n');
    } catch (seqError) {
      console.log('⚠️  Impossible de réinitialiser les séquences (non bloquant)\n');
    }

    // Résumé final
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🎉 NETTOYAGE COMPLET TERMINÉ AVEC SUCCÈS !');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('\n📊 Récapitulatif des suppressions :');
    console.log(`   • ${paymentsDeleted.count} paiement(s)`);
    console.log(`   • ${tenantsDeleted.count} locataire(s)`);
    console.log(`   • ${unitsDeleted.count} unité(s)`);
    console.log(`   • ${propertiesDeleted.count} propriété(s)`);
    console.log(`   • ${configDeleted.count} configuration(s)`);
    console.log('\n✨ La base de données est maintenant vide et prête pour de nouvelles données.');
    console.log('💡 Vous pouvez maintenant exécuter le seed avec : npx prisma db seed\n');

  } catch (error) {
    console.error('❌ ERREUR lors du nettoyage :', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

clearDatabase();
