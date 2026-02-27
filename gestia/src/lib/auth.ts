'use server';

import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { verifyPassword } from '@/lib/password-utils';

// Types
export interface UserSession {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  role: UserRole;
  isActive: boolean;
}

// Authentifier un utilisateur
export async function authenticateUser(
  email: string,
  password: string
): Promise<{ success: true; user: UserSession } | { success: false; error: string }> {
  try {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        password: true,
        role: true,
        isActive: true,
      },
    });

    if (!user) {
      return { success: false, error: 'Email ou mot de passe incorrect' };
    }

    if (!user.isActive) {
      return { success: false, error: 'Compte désactivé. Contactez un administrateur.' };
    }

    const isPasswordValid = await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      return { success: false, error: 'Email ou mot de passe incorrect' };
    }

    // Mettre à jour lastLoginAt
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        nom: user.nom,
        prenom: user.prenom,
        role: user.role,
        isActive: user.isActive,
      },
    };
  } catch (error) {
    console.error('Erreur lors de l\'authentification:', error);
    return { success: false, error: 'Erreur lors de la connexion' };
  }
}

// Vérifier les permissions
export async function hasPermission(userRole: UserRole, requiredRole: UserRole): Promise<boolean> {
  const roleHierarchy: Record<UserRole, number> = {
    ADMIN: 3,
    MANAGER: 2,
    USER: 1,
  };

  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}
