'use client';

import { Building2, Store, UtensilsCrossed, Home } from 'lucide-react';
import { useState } from 'react';

export type BienType = 'maison' | 'magasin' | 'cantine' | 'tous';

interface FilterComponentProps {
  onFilterChange: (type: BienType) => void;
}

const filterOptions: { value: BienType; label: string; icon: React.ElementType }[] = [
  { value: 'tous', label: 'Tous', icon: Building2 },
  { value: 'maison', label: 'Maisons', icon: Home },
  { value: 'magasin', label: 'Magasins', icon: Store },
  { value: 'cantine', label: 'Cantines', icon: UtensilsCrossed },
];

export default function FilterComponent({ onFilterChange }: FilterComponentProps) {
  const [activeFilter, setActiveFilter] = useState<BienType>('tous');

  const handleFilterClick = (type: BienType) => {
    setActiveFilter(type);
    onFilterChange(type);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {filterOptions.map((option) => {
        const Icon = option.icon;
        const isActive = activeFilter === option.value;

        return (
          <button
            key={option.value}
            onClick={() => handleFilterClick(option.value)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
              ${
                isActive
                  ? 'bg-[#0047AB] text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
              }
            `}
          >
            <Icon className="w-4 h-4" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

