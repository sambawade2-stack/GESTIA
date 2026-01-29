import { prisma } from '@/lib/prisma';
import Sidebar from '@/components/Sidebar';
import ParentCard from '@/components/ParentCard';
import OwnerFilter from '@/components/OwnerFilter';
import PropertySearch from '@/components/PropertySearch';
import { Building2, Store, UtensilsCrossed, Home, Plus, Search, MapPin, Euro, User, Phone, BadgeCheck } from 'lucide-react';
import Link from 'next/link';

interface ParcPageProps {
  searchParams: Promise<{ owner?: string; search?: string }>;
}

export default async function ParcPage({ searchParams }: ParcPageProps) {
  const params = await searchParams;
  const selectedOwner = params.owner;
  const searchQuery = params.search || '';

  let properties = [];
  let allOwners = [];
  let error = null;

  try {
    properties = await prisma.property.findMany({
    where: selectedOwner
      ? {
          // Si un propriétaire est sélectionné, on filtre
          ownerName: selectedOwner,
        }
      : undefined,
    include: {
      units: {
        include: {
          tenant: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      },
      _count: { select: { units: true } }, // Pour afficher le nombre de chambres
    },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Récupérer aussi la liste unique des noms de propriétaires pour le menu déroulant
    const allOwnersRaw = await prisma.property.findMany({
      select: { ownerName: true },
      distinct: ['ownerName'],
    });
    // Filtrer les valeurs null côté JavaScript
    allOwners = allOwnersRaw.filter((p) => p.ownerName !== null);
  } catch (err: any) {
    console.error('Erreur lors de la récupération des propriétés:', err);
    error = err.message || 'Erreur lors de la récupération des données';
  }

  // Transformer les données Prisma en format compatible avec l'interface Bien
  const biens = properties.map((property) => {
    const occupiedUnits = property.units.filter((u) => u.tenant !== null);

    // Déterminer le type de bien en fonction du type de la première unité
    // On cherche d'abord une unité de type MAISON, IMMEUBLE, MAGASIN ou CANTINE
    const getBienType = (units: typeof property.units): string => {
      if (!units || units.length === 0) return 'magasin';
      
      // Chercher une unité avec un type de bien principal (MAISON, IMMEUBLE, MAGASIN, CANTINE)
      const mainTypeUnit = units.find(u => 
        u.type === 'MAISON' || u.type === 'IMMEUBLE' || u.type === 'MAGASIN' || u.type === 'CANTINE'
      );
      
      if (mainTypeUnit) {
        switch (mainTypeUnit.type) {
          case 'MAISON':
            return 'maison';
          case 'IMMEUBLE':
            return 'immeuble';
          case 'MAGASIN':
            return 'magasin';
          case 'CANTINE':
            return 'cantine';
          default:
            return 'magasin';
        }
      }
      
      // Si aucune unité principale trouvée, utiliser la première unité
      const firstUnitType = units[0]?.type;
      if (firstUnitType === 'MAISON') return 'maison';
      if (firstUnitType === 'IMMEUBLE') return 'immeuble';
      if (firstUnitType === 'MAGASIN') return 'magasin';
      if (firstUnitType === 'CANTINE') return 'cantine';
      
      return 'magasin';
    };

    return {
      id: property.id,
      nom: property.name, // Utiliser directement name de Prisma
      type: getBienType(property.units),
      adresse: property.address, // Utiliser directement address de Prisma
      loyer: property.units.reduce((sum, u) => sum + u.prix, 0),
      statut: (occupiedUnits.length > 0 ? 'occupé' : 'libre') as 'occupé' | 'libre',
      occupant: occupiedUnits.length > 0 ? occupiedUnits[0].tenant?.nom : undefined,
      ownerName: property.ownerName,
      ownerPhone: property.ownerPhone ?? undefined,
      imageUrl: property.imageUrl,
      sousUnites: property.units.map((unit) => {
        // Mapper le type d'unité Prisma vers le type de sous-unité frontend
        const getSousUniteType = (unitType: string): 'appartement' | 'studio' | 'chambre' => {
          switch (unitType) {
            case 'APPARTEMENT':
              return 'appartement';
            case 'STUDIO':
              return 'studio';
            case 'CHAMBRE':
              return 'chambre';
            // Pour les types de biens principaux, on les traite comme des appartements
            case 'MAISON':
            case 'IMMEUBLE':
            case 'MAGASIN':
            case 'CANTINE':
              return 'appartement';
            default:
              return 'appartement';
          }
        };

        return {
          id: unit.id,
          nom: unit.type,
          type: getSousUniteType(unit.type),
          loyer: unit.prix,
          statut: (unit.tenant
            ? unit.tenant.statut === 'ACTIF'
              ? 'régulier'
              : unit.tenant.statut === 'EN_RETARD'
                ? 'en_retard'
                : 'préavis'
            : 'vacant') as 'régulier' | 'en_retard' | 'préavis' | 'vacant',
          occupant: unit.tenant?.nom,
        };
      }),
    };
  });

  // Filtrer les biens par recherche si un terme de recherche est fourni
  const filteredBiens = searchQuery
    ? biens.filter((bien) => {
        const query = searchQuery.toLowerCase();
        return (
          bien.nom.toLowerCase().includes(query) ||
          bien.adresse.toLowerCase().includes(query) ||
          (bien.ownerName && bien.ownerName.toLowerCase().includes(query))
        );
      })
    : biens;

  const { biensParents, biensSimples } = {
    biensParents: filteredBiens.filter((bien) => bien.sousUnites && bien.sousUnites.length > 0),
    biensSimples: filteredBiens.filter((bien) => !bien.sousUnites || bien.sousUnites.length === 0),
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'maison':
        return Home;
      case 'magasin':
        return Building2;
      case 'cantine':
        return UtensilsCrossed;
      case 'appartement':
        return Building2;
      case 'immeuble':
        return Building2;
      default:
        return Building2;
    }
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      maison: 'bg-blue-100 text-blue-600',
      magasin: 'bg-purple-100 text-purple-600',
      cantine: 'bg-orange-100 text-orange-600',
      appartement: 'bg-green-100 text-green-600',
      immeuble: 'bg-purple-100 text-purple-600',
    };
    return colors[type] || 'bg-gray-100 text-gray-600';
  };

  // Afficher une erreur si la connexion à la base de données échoue
  if (error) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64">
          <div className="p-8 lg:p-12">
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <h2 className="text-xl font-semibold text-red-900 mb-2">Erreur de connexion à la base de données</h2>
              <p className="text-red-700 mb-4">{error}</p>
              <div className="text-sm text-red-600 space-y-2">
                <p>Vérifiez que :</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>La base de données PostgreSQL est démarrée</li>
                  <li>La variable DATABASE_URL est correctement configurée dans le fichier .env</li>
                  <li>Les migrations sont appliquées (npx prisma migrate deploy)</li>
                </ul>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 lg:ml-64">
        <div className="p-8 lg:p-12 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Parc Immobilier</h1>
              <p className="text-gray-600">Gestion de votre patrimoine immobilier</p>
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              {/* Barre de recherche */}
              <PropertySearch initialValue={searchQuery} />
              {/* Filtre par propriétaire */}
              <OwnerFilter owners={allOwners} />
            </div>
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total des biens</p>
                  <p className="text-2xl font-bold text-gray-900">{filteredBiens.length}</p>
                </div>
                <Building2 className="w-8 h-8 text-[#0047AB]" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Propriétaires</p>
                  <p className="text-2xl font-bold text-gray-900">{allOwners.length}</p>
                </div>
                <User className="w-8 h-8 text-[#0047AB]" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total unités</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {filteredBiens.reduce((sum, bien) => sum + (bien.sousUnites?.length || 0), 0)}
                  </p>
                </div>
                <Home className="w-8 h-8 text-[#0047AB]" />
              </div>
            </div>
          </div>

          {/* Liste des biens parents */}
          {biensParents.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Biens avec sous-unités ({biensParents.length})
              </h2>
              <div className="space-y-4">
                {biensParents.map((bien) => (
                  <ParentCard key={bien.id} bien={bien} />
                ))}
              </div>
            </div>
          )}

          {/* Liste des biens simples */}
          {biensSimples.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Biens simples ({biensSimples.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {biensSimples.map((bien) => {
                  const Icon = getTypeIcon(bien.type);
                  return (
                    <div
                      key={bien.id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                    >
                      <div className="p-6">
                        {/* Header avec icône et badge */}
                        <div className="flex items-start justify-between mb-4">
                          <div className={`p-3 rounded-lg ${getTypeColor(bien.type)}`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium border ${
                              bien.statut === 'occupé'
                                ? 'bg-green-100 text-green-800 border border-green-200'
                                : 'bg-gray-100 text-gray-800 border border-gray-200'
                            }`}
                          >
                            {bien.statut === 'occupé' ? 'Occupé' : 'Vacant'}
                          </span>
                        </div>

                        {/* Nom et adresse */}
                        <div className="mb-4">
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{bien.nom}</h3>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPin className="w-4 h-4" />
                            <span className="line-clamp-1">{bien.adresse}</span>
                          </div>
                        </div>

                        {/* Occupant */}
                        <div className="mb-4 pb-4 border-b border-gray-100">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <span
                              className={`text-sm ${
                                bien.occupant
                                  ? 'text-gray-900 font-medium'
                                  : 'text-gray-400 italic'
                              }`}
                            >
                              {bien.occupant || 'Vacant'}
                            </span>
                          </div>
                        </div>

                        {/* Informations du propriétaire */}
                        {(bien.ownerName || bien.ownerPhone) && (
                          <div className="mb-4 pb-4 border-b border-gray-100">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <User className="w-4 h-4 text-gray-400" />
                                <span className="font-medium">
                                  {bien.ownerName || 'Propriétaire non renseigné'}
                                </span>
                                {bien.ownerPhone && (
                                  <a
                                    href={`tel:${bien.ownerPhone}`}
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
                          </div>
                        )}

                        {/* Loyer et boutons */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs text-gray-600 mb-1">Loyer mensuel</p>
                              <p className="text-xl font-bold text-gray-900">
                                {bien.loyer.toLocaleString('fr-FR')} FCFA
                              </p>
                            </div>
                          </div>
                          <Link
                            href={`/biens/${bien.id}`}
                            className="block w-full text-center px-4 py-2 rounded-lg border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
                          >
                            Voir détails
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Message si aucun bien */}
          {filteredBiens.length === 0 && (
            <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
              <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun bien trouvé</h3>
              <p className="text-gray-600 mb-4">
                {searchQuery
                  ? `Aucun bien trouvé pour "${searchQuery}".`
                  : selectedOwner
                  ? `Aucun bien trouvé pour le propriétaire "${selectedOwner}".`
                  : 'Aucun bien dans votre patrimoine.'}
              </p>
              {!searchQuery && !selectedOwner && properties.length === 0 && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg max-w-md mx-auto">
                  <p className="text-sm text-blue-800">
                    💡 La base de données semble vide. Exécutez{' '}
                    <code className="bg-blue-100 px-2 py-1 rounded">npx prisma db seed</code>{' '}
                    pour remplir la base de données avec des données de test.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

