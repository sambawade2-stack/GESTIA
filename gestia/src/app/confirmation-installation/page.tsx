'use client';

import Sidebar from '@/components/Sidebar';
import InstallationConfirmationCard from '@/components/InstallationConfirmationCard';

export default function ConfirmationInstallationPage() {
  // Données d'exemple pour Samba Mamadou Wade
  const occupantData = {
    name: 'Samba Mamadou Wade',
    contractUrl: 'http://www.gestia.com/api/pdf/c6202621-9168-4345-b500-eff60cbc88a0',
    caution: 900000, // 900k FCFA
    loyer: 300000, // 300k FCFA
    dateEntree: new Date().toISOString(),
    bienNom: 'Villa Moderne - Almadies',
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12">
          <div className="max-w-2xl mx-auto">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Confirmation d'installation</h1>
              <p className="text-gray-600">Détails de l'installation du locataire</p>
            </div>
            
            <InstallationConfirmationCard
              occupantName={occupantData.name}
              contractUrl={occupantData.contractUrl}
              caution={occupantData.caution}
              loyer={occupantData.loyer}
              dateEntree={occupantData.dateEntree}
              bienNom={occupantData.bienNom}
              onDownload={() => {
                console.log('Téléchargement du contrat initié');
              }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
