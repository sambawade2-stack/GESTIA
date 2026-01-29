import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Récupérer ou créer la configuration de l'agence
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
    
    return NextResponse.json({
      agencyName: config.agencyName || 'GESTIA',
      lateDayThreshold: config.lateDayThreshold,
      commissionRate: config.commissionRate || 10,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la configuration:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération de la configuration', lateDayThreshold: 5 },
      { status: 500 }
    );
  }
}

