'use client';

import { Calendar, FileWarning, AlertTriangle } from 'lucide-react';
import { Alerte } from '@/lib/mockData';

interface AlerteCardProps {
  alerte: Alerte;
}

export default function AlerteCard({ alerte }: AlerteCardProps) {
  const getIcon = () => {
    if (alerte.type === 'contrat') return Calendar;
    return FileWarning;
  };

  const getUrgencyColor = () => {
    switch (alerte.urgence) {
      case 'haute':
        return 'border-red-200 bg-red-50';
      case 'moyenne':
        return 'border-orange-200 bg-orange-50';
      default:
        return 'border-yellow-200 bg-yellow-50';
    }
  };

  const getUrgencyBadge = () => {
    switch (alerte.urgence) {
      case 'haute':
        return 'bg-red-500 text-white';
      case 'moyenne':
        return 'bg-orange-500 text-white';
      default:
        return 'bg-yellow-500 text-white';
    }
  };

  const Icon = getIcon();

  return (
    <div className={`bg-white rounded-xl border-2 ${getUrgencyColor()} p-6 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4 flex-1">
          <div className="p-3 rounded-lg bg-white shadow-sm">
            <Icon className="w-6 h-6 text-[#0047AB]" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold text-gray-900">{alerte.titre}</h3>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyBadge()}`}>
                {alerte.urgence === 'haute' ? 'Urgent' : alerte.urgence === 'moyenne' ? 'Moyen' : 'Faible'}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-3">{alerte.description}</p>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Calendar className="w-4 h-4" />
              <span>Échéance: {new Date(alerte.date).toLocaleDateString('fr-FR', { 
                day: '2-digit', 
                month: 'long', 
                year: 'numeric' 
              })}</span>
            </div>
          </div>
        </div>
        <AlertTriangle className={`w-5 h-5 ${
          alerte.urgence === 'haute' ? 'text-red-500' : 
          alerte.urgence === 'moyenne' ? 'text-orange-500' : 
          'text-yellow-500'
        }`} />
      </div>
    </div>
  );
}

