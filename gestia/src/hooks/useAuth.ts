'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface UserData {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  role: 'ADMIN' | 'MANAGER' | 'USER';
  isActive: boolean;
}

export function useAuth(requiredRole?: 'ADMIN' | 'MANAGER' | 'USER') {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Récupérer le cookie gestia_user (non HTTP-only, accessible en JS)
    const getCookie = (name: string): string | null => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) {
        return parts.pop()?.split(';').shift() || null;
      }
      return null;
    };

    const userCookie = getCookie('gestia_user');

    if (!userCookie) {
      router.push('/login');
      setLoading(false);
      return;
    }

    try {
      const userData = JSON.parse(decodeURIComponent(userCookie));
      setUser(userData);

      // Vérifier le rôle requis
      if (requiredRole) {
        const roleHierarchy: Record<'ADMIN' | 'MANAGER' | 'USER', number> = {
          ADMIN: 3,
          MANAGER: 2,
          USER: 1
        };
        const hasPermission = roleHierarchy[userData.role as 'ADMIN' | 'MANAGER' | 'USER'] >= roleHierarchy[requiredRole];

        if (!hasPermission) {
          router.push('/');
        }
      }
    } catch (error) {
      console.error('Erreur de parsing user cookie:', error);
      router.push('/login');
    } finally {
      setLoading(false);
    }
  }, [router, requiredRole]);

  return { user, loading };
}
