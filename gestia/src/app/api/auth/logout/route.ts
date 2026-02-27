import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true });

  // Supprimer les cookies d'authentification
  response.cookies.delete('gestia_token');
  response.cookies.delete('gestia_user');

  return response;
}
