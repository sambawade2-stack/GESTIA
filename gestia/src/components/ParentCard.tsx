'use client';

import { useState, useRef } from 'react';
import { Home, Building2, ChevronDown, ChevronUp, MapPin, User, Printer, FileText, Phone, BadgeCheck } from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { SousUnite, StatutUnite } from '@/lib/mockData';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FactureMenu from './FactureMenu';

interface Bien {
  id: string;
  nom: string;
  type: string;
  adresse: string;
  loyer: number;
  statut: 'occupé' | 'libre';
  sousUnites?: SousUnite[];
  ownerName?: string;
  ownerPhone?: string;
  imageUrl?: string | null;
}

interface ParentCardProps {
  bien: Bien;
}

export default function ParentCard({ bien }: ParentCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFactureMenuOpen, setIsFactureMenuOpen] = useState(false);
  const factureButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  if (!bien.sousUnites || bien.sousUnites.length === 0) {
    return null; // Ne pas afficher si pas de sous-unités
  }

  const handleFacturer = () => {
    // Rediriger vers la page finances pour générer une nouvelle facture
    router.push('/finances');
  };

  // Utiliser les sous-unités (déjà filtrées par la page parent)
  const sousUnites = bien.sousUnites;
  const totalUnites = sousUnites.length;
  const unitesOccupees = sousUnites.filter(
    (u) => u.statut !== 'vacant'
  ).length;
  const loyerTotal = sousUnites.reduce((sum, u) => sum + u.loyer, 0);

  const getStatutColor = (statut: StatutUnite) => {
    const colors = {
      régulier: 'bg-green-100 text-green-800 border-green-200',
      en_retard: 'bg-red-100 text-red-800 border-red-200',
      préavis: 'bg-orange-100 text-orange-800 border-orange-200',
      vacant: 'bg-gray-100 text-gray-800 border-gray-200',
    };
    return colors[statut];
  };

  const getStatutLabel = (statut: StatutUnite) => {
    const labels = {
      régulier: 'Régulier',
      en_retard: 'En Retard',
      préavis: 'Préavis',
      vacant: 'Vacant',
    };
    return labels[statut];
  };

  const getTypeIcon = () => {
    return bien.type === 'immeuble' ? Building2 : Home;
  };

  const getTypeColor = () => {
    return bien.type === 'immeuble' 
      ? 'bg-purple-100 text-purple-600' 
      : 'bg-blue-100 text-blue-600';
  };

  const Icon = getTypeIcon();

  const handleFactureClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFactureMenuOpen(!isFactureMenuOpen);
  };

  const getMenuPosition = () => {
    if (factureButtonRef.current) {
      const rect = factureButtonRef.current.getBoundingClientRect();
      return {
        top: rect.bottom + window.scrollY + 4,
        left: rect.right + window.scrollX - 220, // Ajuster pour aligner à droite
      };
    }
    return undefined;
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-visible relative overflow-hidden">
      {/* Carte Parent */}
      <div
        className="p-6 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 flex-1">
            {/* Icône */}
            <div className={`p-3 rounded-lg ${getTypeColor()}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-semibold text-gray-900">{bien.nom}</h3>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                  {unitesOccupees}/{totalUnites} unités occupées
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                <MapPin className="w-4 h-4" />
                <span>{bien.adresse}</span>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <XOFIcon size={16} className="text-gray-400" />
                  <span className="text-gray-900 font-semibold">
                    {loyerTotal.toLocaleString('fr-FR')} FCFA/mois
                  </span>
                </div>
                <span className="text-gray-400">•</span>
                <span className="text-gray-600">
                  {totalUnites} {totalUnites > 1 ? 'unités' : 'unité'}
                </span>
              </div>
              
              {/* Informations du propriétaire */}
              {(bien.ownerName || bien.ownerPhone) && (
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="font-medium">{bien.ownerName || 'Propriétaire non renseigné'}</span>
                    {bien.ownerPhone && (
                      <a
                        href={`tel:${bien.ownerPhone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="ml-2 p-1.5 rounded-lg hover:bg-blue-50 transition-colors group"
                        title={`Appeler ${bien.ownerPhone}`}
                      >
                        <Phone className="w-4 h-4 text-gray-400 group-hover:text-[#0047AB] transition-colors" />
                      </a>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1">
                    <BadgeCheck className="w-3 h-3" />
                    Mandat Agence
                  </span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Bouton Facture */}
            <button
              ref={factureButtonRef}
              onClick={handleFactureClick}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors relative"
              aria-label="Générer la facture"
            >
              <Printer className="w-5 h-5 text-[#0047AB]" />
            </button>
            {/* Bouton Expand/Collapse */}
            <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              {isExpanded ? (
                <ChevronUp className="w-5 h-5 text-gray-600" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-600" />
              )}
            </button>
          </div>
        </div>
        
        {/* Bouton Facturer en bas */}
        {(!bien.ownerName && !bien.ownerPhone) && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleFacturer();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0047AB] text-white text-sm font-medium hover:bg-[#003d8f] transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Facturer</span>
            </button>
          </div>
        )}
      </div>

      {/* Menu Facture */}
      <FactureMenu
        bienId={bien.id}
        isOpen={isFactureMenuOpen}
        onClose={() => setIsFactureMenuOpen(false)}
        position={getMenuPosition()}
      />

      {/* Liste des sous-unités (expandable) */}
      {isExpanded && (
        <div className="border-t border-gray-100 bg-gray-50">
          <div className="p-4 space-y-3">
            {sousUnites.map((unite) => (
              <div
                key={unite.id}
                className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-semibold text-gray-900">{unite.nom}</h4>
                      <span className="px-2 py-1 rounded-full text-xs font-medium border capitalize">
                        {unite.type}
                      </span>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatutColor(
                          unite.statut
                        )}`}
                      >
                        {getStatutLabel(unite.statut)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      {unite.occupant ? (
                        <>
                          <User className="w-4 h-4" />
                          <span className="font-medium">{unite.occupant}</span>
                        </>
                      ) : (
                        <span className="text-gray-400 italic">Aucun occupant</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <XOFIcon size={16} className="text-gray-400" />
                      <span className="text-gray-900 font-semibold">
                        {unite.loyer.toLocaleString('fr-FR')} FCFA/mois
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/biens/${bien.id}?unite=${unite.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="ml-4 px-4 py-2 rounded-lg bg-[#0047AB] text-white text-sm font-medium hover:bg-[#003d8f] transition-colors"
                  >
                    Détails
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

