import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function dropMigrationsTable() {
  console.log('🗑️  Suppression de la table _prisma_migrations...');

  try {
    // Supprimer la table _prisma_migrations
    await prisma.$executeRawUnsafe('DROP TABLE IF EXISTS "_prisma_migrations" CASCADE;');
    console.log('✅ Table _prisma_migrations supprimée avec succès !');
  } catch (error) {
    console.error('❌ Erreur lors de la suppression:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

dropMigrationsTable();
