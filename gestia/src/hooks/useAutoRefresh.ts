'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface UseAutoRefreshOptions {
  enabled?: boolean;
  interval?: number; // Intervalle en millisecondes (défaut: 30000 = 30 secondes)
  onFocus?: boolean; // Rafraîchir quand la fenêtre reprend le focus
  onVisibilityChange?: boolean; // Rafraîchir quand l'onglet devient visible
}

/**
 * Hook personnalisé pour gérer le rafraîchissement automatique des données
 * avec cache intelligent et polling
 */
export function useAutoRefresh<T>(
  fetchFn: () => Promise<T>,
  options: UseAutoRefreshOptions = {}
) {
  const {
    enabled = true,
    interval = 30000, // 30 secondes par défaut
    onFocus = true,
    onVisibilityChange = true,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  const fetchData = useCallback(async (silent = false) => {
    // Annuler la requête précédente si elle existe
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Créer un nouveau AbortController pour cette requête
    abortControllerRef.current = new AbortController();

    try {
      if (!silent) {
        setLoading(true);
      }
      setError(null);

      const result = await fetchFn();
      
      if (isMountedRef.current && !abortControllerRef.current.signal.aborted) {
        setData(result);
        setLastFetch(new Date());
        setError(null);
      }
    } catch (err) {
      if (isMountedRef.current && !abortControllerRef.current.signal.aborted) {
        // Ignorer les erreurs d'annulation
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err instanceof Error ? err : new Error('Erreur inconnue'));
        }
      }
    } finally {
      if (isMountedRef.current && !abortControllerRef.current.signal.aborted) {
        setLoading(false);
      }
    }
  }, [fetchFn]);

  // Rafraîchir les données
  const refresh = useCallback(() => {
    fetchData(false);
  }, [fetchData]);

  // Rafraîchir silencieusement (sans afficher le loading)
  const refreshSilent = useCallback(() => {
    fetchData(true);
  }, [fetchData]);

  useEffect(() => {
    isMountedRef.current = true;

    // Chargement initial
    if (enabled) {
      fetchData();
    }

    // Configurer le polling automatique
    if (enabled && interval > 0) {
      intervalRef.current = setInterval(() => {
        refreshSilent();
      }, interval);
    }

    // Rafraîchir quand la fenêtre reprend le focus
    const handleFocus = () => {
      if (enabled && onFocus) {
        refreshSilent();
      }
    };

    // Rafraîchir quand l'onglet devient visible
    const handleVisibilityChange = () => {
      if (enabled && onVisibilityChange && document.visibilityState === 'visible') {
        refreshSilent();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Nettoyage
    return () => {
      isMountedRef.current = false;
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, interval, onFocus, onVisibilityChange, refreshSilent, fetchData]);

  return {
    data,
    loading,
    error,
    refresh,
    refreshSilent,
    lastFetch,
  };
}
