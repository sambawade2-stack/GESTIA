import { cookies } from 'next/headers';
import type { UserRole } from '@prisma/client';

export interface AuthUser {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  role: UserRole;
  isActive: boolean;
}

/**
 * Récupère l'utilisateur connecté depuis les cookies
 * Retourne null si non connecté
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const userCookie = cookieStore.get('gestia_user');

    if (!userCookie) {
      return null;
    }

    const user = JSON.parse(userCookie.value);

    // Vérifier que l'utilisateur est actif
    if (!user.isActive) {
      return null;
    }

    return user as AuthUser;
  } catch (error) {
    console.error('Erreur getAuthUser:', error);
    return null;
  }
}

/**
 * Vérifie que l'utilisateur a le rôle requis
 * Lance une erreur si non autorisé
 */
export async function requireRole(requiredRole: UserRole): Promise<AuthUser> {
  const user = await getAuthUser();

  if (!user) {
    throw new Error('Non authentifié');
  }

  const roleHierarchy: Record<UserRole, number> = {
    ADMIN: 3,
    MANAGER: 2,
    USER: 1,
  };

  const userLevel = roleHierarchy[user.role];
  const requiredLevel = roleHierarchy[requiredRole];

  if (userLevel < requiredLevel) {
    throw new Error(`Permission refusée. Rôle ${requiredRole} requis.`);
  }

  return user;
}

/**
 * Vérifie simplement que l'utilisateur est connecté
 */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser();

  if (!user) {
    throw new Error('Non authentifié');
  }

  return user;
}
