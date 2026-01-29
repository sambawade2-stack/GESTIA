'use client';

import { useState, useRef, useEffect } from 'react';
import { FileText, Calendar, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Facture } from '@/lib/mockData';

interface FactureMenuProps {
  bienId: string;
  isOpen: boolean;
  onClose: () => void;
  position?: { top: number; left: number };
}

export default function FactureMenu({ bienId, isOpen, onClose, position }: FactureMenuProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [derniereFacture, setDerniereFacture] = useState<Facture | null>(null);

  useEffect(() => {
    // TODO: Récupérer la dernière facture depuis l'API
    // fetch(`/api/factures?bienId=${bienId}&limit=1`).then(res => res.json()).then(data => {
    //   if (data.length > 0) setDerniereFacture(data[0]);
    // });
  }, [bienId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleVoirDerniereFacture = () => {
    if (derniereFacture) {
      router.push(`/facturation/${derniereFacture.id}`);
    }
    onClose();
  };

  const handleGenererFacture = () => {
    // Ici, vous pourriez ouvrir une modale ou rediriger vers une page de génération
    console.log('Générer facture pour le bien', bienId);
    alert(`Génération de la facture pour le bien ${bienId} en cours...`);
    onClose();
  };

  const menuStyle = position
    ? {
        position: 'fixed' as const,
        top: `${position.top}px`,
        left: `${position.left}px`,
        zIndex: 50,
      }
    : {
        position: 'absolute' as const,
        top: '100%',
        right: 0,
        marginTop: '0.5rem',
        zIndex: 50,
      };

  return (
    <div
      ref={menuRef}
      style={menuStyle}
      className="bg-white border border-gray-200 rounded-lg shadow-lg min-w-[220px] animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="p-2">
        {derniereFacture ? (
          <button
            onClick={handleVoirDerniereFacture}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
          >
            <FileText className="w-4 h-4 text-[#0047AB]" />
            <div className="flex-1">
              <div className="text-sm font-medium text-gray-900">Voir la dernière facture</div>
              <div className="text-xs text-gray-500">N° {derniereFacture.id}</div>
            </div>
          </button>
        ) : (
          <div className="px-4 py-3 text-sm text-gray-500">
            Aucune facture trouvée
          </div>
        )}
        <button
          onClick={handleGenererFacture}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
        >
          <Calendar className="w-4 h-4 text-[#0047AB]" />
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900">Générer pour ce mois</div>
            <div className="text-xs text-gray-500">Créer une nouvelle facture</div>
          </div>
        </button>
      </div>
    </div>
  );
}

