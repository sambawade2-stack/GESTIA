'use client';

import InvoiceTemplate from '@/components/InvoiceTemplate';
import { Facture } from '@/lib/mockData';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function FacturePage() {
  const params = useParams();
  const router = useRouter();
  const factureId = params.id as string;
  const [facture, setFacture] = useState<Facture | undefined>(undefined);

  useEffect(() => {
    // TODO: Récupérer la facture depuis l'API si ce n'est pas un reçu temporaire
    // if (!factureId.startsWith('RECU-')) {
    //   fetch(`/api/factures/${factureId}`).then(res => res.json()).then(data => setFacture(data));
    // }
  }, [factureId]);

  // Vérifier si c'est un reçu temporaire depuis sessionStorage
  useEffect(() => {
    if (!facture && typeof window !== 'undefined') {
      const factureTempStr = sessionStorage.getItem('factureTemp');
      const isReçu = sessionStorage.getItem('isReçuPaiement');
      
      if (factureTempStr && factureId.startsWith('RECU-')) {
        try {
          const factureTemp: Facture = JSON.parse(factureTempStr);
          if (factureTemp.id === factureId) {
            setFacture(factureTemp);
            // Nettoyer sessionStorage après utilisation
            if (isReçu === 'true') {
              // Auto-impression pour les reçus
              setTimeout(() => {
                window.print();
              }, 500);
            }
          }
        } catch (e) {
          console.error('Erreur lors du parsing de la facture temporaire:', e);
        }
      }
    }
  }, [factureId, facture]);

  if (!facture) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Facture non trouvée</h2>
          <p className="text-gray-600 mb-6">La facture que vous recherchez n'existe pas.</p>
          <Link
            href="/facturation"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à la facturation</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Bouton retour - masqué lors de l'impression */}
      <div className="print:hidden fixed top-4 left-4 z-50">
        <Link
          href="/facturation"
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour</span>
        </Link>
      </div>
      
      <InvoiceTemplate facture={facture} />
    </div>
  );
}

