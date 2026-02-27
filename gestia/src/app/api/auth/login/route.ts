import { NextResponse } from 'next/server';
import { authenticateUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email et mot de passe requis' },
        { status: 400 }
      );
    }

    const result = await authenticateUser(email, password);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 401 }
      );
    }

    // Créer la réponse avec cookies HTTP-only sécurisés
    const response = NextResponse.json({
      success: true,
      user: result.user,
    });

    // Cookie pour le token (HTTP-only, Secure en production, SameSite)
    response.cookies.set({
      name: 'gestia_token',
      value: 'authenticated',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 jours
      path: '/',
    });

    // Cookie pour les données utilisateur (accessible côté client pour l'UI)
    response.cookies.set({
      name: 'gestia_user',
      value: JSON.stringify(result.user),
      httpOnly: false, // Accessible en JS pour affichage UI
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Erreur API login:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
