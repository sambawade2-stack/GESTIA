'use client';

import { Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';

interface PropertySearchProps {
  initialValue?: string;
}

export default function PropertySearch({ initialValue = '' }: PropertySearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(initialValue);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mettre à jour la valeur locale quand initialValue change (après navigation)
  useEffect(() => {
    setSearchQuery(initialValue);
  }, [initialValue]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);

    // Annuler le timeout précédent
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Débounce : attendre 500ms avant de mettre à jour l'URL
    timeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      
      if (value.trim()) {
        params.set('search', value.trim());
      } else {
        params.delete('search');
      }

      // Conserver le filtre par propriétaire s'il existe
      const owner = searchParams.get('owner');
      if (owner) {
        params.set('owner', owner);
      }

      router.push(`/parc-immobilier?${params.toString()}`);
    }, 500);
  };

  // Nettoyer le timeout au démontage
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="relative">
      <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
      <input
        type="text"
        placeholder="Rechercher un bien, adresse, propriétaire..."
        value={searchQuery}
        onChange={(e) => handleSearchChange(e.target.value)}
        className="w-full sm:w-64 pl-12 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white text-sm"
      />
    </div>
  );
}
