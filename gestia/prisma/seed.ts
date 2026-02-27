import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Début du remplissage de la base de données...');

  // Créer la configuration de l'agence
  const agencyConfig = await prisma.agencyConfig.create({
    data: {
      agencyName: 'GESTIA',
      lateDayThreshold: 5,
      commissionRate: 10,
    },
  });

  // Propriété 1 : Villa Moderne avec Piscine
  const property1 = await prisma.property.create({
    data: {
      name: "Villa Moderne avec Piscine",
      address: "Almadies, Dakar",
      ownerName: "M. Amadou Diop",
      ownerPhone: "77 123 45 67",
      imageUrl: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80",
      units: {
        create: [
          {
            type: "MAISON",
            prix: 450000, // Prix du loyer mensuel en FCFA
          }
        ]
      }
    }
  });

  // Propriété 2 : Appartement de Luxe - Plateau
  const property2 = await prisma.property.create({
    data: {
      name: "Appartement de Luxe - Plateau",
      address: "Plateau, Dakar",
      ownerName: "Mme. Fatou Ndiaye",
      ownerPhone: "78 987 65 43",
      imageUrl: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
      units: {
        create: [
          {
            type: "APPARTEMENT",
            prix: 300000, // Prix du loyer mensuel en FCFA
          }
        ]
      }
    }
  });

  // Propriété 3 : Studio - Mermoz
  const property3 = await prisma.property.create({
    data: {
      name: "Studio Cosy - Mermoz",
      address: "Mermoz, Dakar",
      ownerName: "M. Moussa Ba",
      ownerPhone: "76 555 12 34",
      imageUrl: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
      units: {
        create: [
          {
            type: "STUDIO",
            prix: 150000, // Prix du loyer mensuel en FCFA
          }
        ]
      }
    }
  });

  // Propriété 4 : Chambre - Grand Dakar
  const property4 = await prisma.property.create({
    data: {
      name: "Chambre Meublée - Grand Dakar",
      address: "Grand Dakar, Dakar",
      ownerName: "M. Ibrahima Seck",
      ownerPhone: "70 234 56 78",
      imageUrl: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80",
      units: {
        create: [
          {
            type: "CHAMBRE",
            prix: 75000, // Prix du loyer mensuel en FCFA
          }
        ]
      }
    }
  });

  // Propriété 5 : Magasin - Médina
  const property5 = await prisma.property.create({
    data: {
      name: "Local Commercial - Médina",
      address: "Médina, Dakar",
      ownerName: "Mme. Aissatou Fall",
      ownerPhone: "77 345 67 89",
      imageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80",
      units: {
        create: [
          {
            type: "MAGASIN",
            prix: 200000, // Prix du loyer mensuel en FCFA
          }
        ]
      }
    }
  });

  // Propriété 6 : Maison Familiale - Yoff
  const property6 = await prisma.property.create({
    data: {
      name: "Maison Familiale - Yoff",
      address: "Yoff, Dakar",
      ownerName: "M. Ousmane Sarr",
      ownerPhone: "78 456 78 90",
      imageUrl: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=800&q=80",
      units: {
        create: [
          {
            type: "MAISON",
            prix: 350000, // Prix du loyer mensuel en FCFA
          }
        ]
      }
    }
  });

  console.log('Base de données remplie avec succès !');
  console.log(`✅ ${6} propriétés créées avec leurs unités`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// ============================================
// CRÉATION DE L'UTILISATEUR ADMIN INITIAL
// ============================================

import { hashPassword } from '../src/lib/password-utils';

async function seedAdminUser() {
  console.log('🔐 Création de l\'utilisateur admin...');
  
  const adminEmail = 'admin@gestia.com';
  
  // Vérifier si l'admin existe déjà
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    console.log('✓ Utilisateur admin déjà existant');
    return;
  }

  // Créer l'admin par défaut
  const hashedPassword = await hashPassword('admin123');
  
  await prisma.user.create({
    data: {
      email: adminEmail,
      nom: 'Administrateur',
      prenom: 'GESTIA',
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
    },
  });

  console.log('✓ Utilisateur admin créé:');
  console.log('   Email: admin@gestia.com');
  console.log('   Mot de passe: admin123');
  console.log('   ⚠️  IMPORTANT: Changez ce mot de passe après la première connexion!');
}

// Appeler la fonction de seed pour l'admin
seedAdminUser();
