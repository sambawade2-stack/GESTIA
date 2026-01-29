'use client';

import { MapPin } from 'lucide-react';
import { useState } from 'react';

export default function MapViewButton() {
  const [isMapView, setIsMapView] = useState(false);

  const handleToggle = () => {
    setIsMapView(!isMapView);
    // Ici, vous pourrez intégrer Mapbox plus tard
    if (!isMapView) {
      console.log('Vue carte activée - Intégration Mapbox à venir');
    }
  };

  return (
    <div>
      <button
        onClick={handleToggle}
        className={`
          flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
          ${
            isMapView
              ? 'bg-[#0047AB] text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
          }
        `}
      >
        <MapPin className="w-4 h-4" />
        <span>Vue Carte</span>
      </button>
      
      {isMapView && (
        <div className="mt-4 bg-gray-100 rounded-xl border border-gray-200 p-8 min-h-[400px] flex items-center justify-center">
          <div className="text-center">
            <MapPin className="w-16 h-16 text-[#0047AB] mx-auto mb-4 opacity-50" />
            <p className="text-gray-600 font-medium">Carte interactive</p>
            <p className="text-sm text-gray-500 mt-2">
              Intégration Mapbox à venir
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

