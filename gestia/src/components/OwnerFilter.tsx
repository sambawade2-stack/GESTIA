'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, X } from 'lucide-react';

interface OwnerFilterProps {
  owners: Array<{ ownerName: string | null }>;
}

export default function OwnerFilter({ owners }: OwnerFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedOwner = searchParams.get('owner') || '';

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const owner = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    
    if (owner) {
      params.set('owner', owner);
    } else {
      params.delete('owner');
    }
    
    // Conserver le paramètre de recherche s'il existe
    const search = searchParams.get('search');
    if (search) {
      params.set('search', search);
    }
    
    router.push(`/parc-immobilier?${params.toString()}`);
  };

  const handleReset = () => {
    const params = new URLSearchParams();
    // Conserver le paramètre de recherche s'il existe
    const search = searchParams.get('search');
    if (search) {
      params.set('search', search);
    }
    router.push(`/parc-immobilier${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="flex items-center gap-3">
      {/* Select pour filtrer par propriétaire */}
      <div className="relative">
        <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <select
          value={selectedOwner}
          onChange={handleChange}
          className="pl-10 pr-10 py-2.5 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:border-[#0047AB] focus:outline-none focus:ring-2 focus:ring-[#0047AB] focus:border-transparent transition-colors appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23374151\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e')] bg-no-repeat bg-right bg-[length:20px] pr-10 min-w-[200px] shadow-sm"
        >
          <option value="">Tous les propriétaires</option>
          {owners.map((owner, index) => (
            <option key={index} value={owner.ownerName || ''}>
              {owner.ownerName || 'Sans nom'}
            </option>
          ))}
        </select>
      </div>

      {/* Bouton Réinitialiser */}
      {selectedOwner && (
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-colors shadow-sm"
          title="Réinitialiser le filtre"
        >
          <X className="w-4 h-4" />
          <span>Réinitialiser</span>
        </button>
      )}
    </div>
  );
}

