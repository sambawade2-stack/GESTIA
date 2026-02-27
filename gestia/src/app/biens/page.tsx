'use client';

import Sidebar from '@/components/Sidebar';
import ParentCard from '@/components/ParentCard';
import FactureMenu from '@/components/FactureMenu';
import SlideOver from '@/components/SlideOver';
import AddSousUniteForm from '@/components/AddSousUniteForm';
import AddPropertyForm from '@/components/AddPropertyForm';
import { Building2, Store, UtensilsCrossed, Home, Plus, Search, MapPin, User, Printer, FileText, Loader2, Phone, BadgeCheck } from 'lucide-react';
import { useState, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

type BienType = 'maison' | 'magasin' | 'cantine' | 'immeuble' | 'tous';
type SousUniteType = 'appartement' | 'studio' | 'chambre' | 'tous';

interface Property {
  id: string;
  nom: string; // Transformé depuis 'name' par l'API
  adresse: string; // Transformé depuis 'address' par l'API
  ownerName?: string;
  ownerPhone?: string;
  imageUrl?: string | null;
  units: Array<{
    id: string;
    type: string;
    prix: number;
    surface: number | null;
    tenant: {
      id: string;
      nom: string;
      statut: string;
    } | null;
  }>;
}

interface Bien {
  id: string;
  nom: string;
  type: 'maison' | 'magasin' | 'cantine' | 'immeuble' | 'appartement';
  adresse: string;
  loyer: number;
  statut: 'occupé' | 'libre';
  occupant?: string;
  ownerName?: string;
  ownerPhone?: string;
  imageUrl?: string | null;
  sousUnites?: Array<{
    id: string;
    nom: string;
    type: 'appartement' | 'studio' | 'chambre';
    loyer: number;
    statut: 'régulier' | 'en_retard' | 'préavis' | 'vacant';
    occupant?: string;
  }>;
}

export default function BiensPage() {
  const { user, loading: authLoading } = useAuth();
  const [filteredType, setFilteredType] = useState<BienType>('tous');
  const [filteredSousUniteType, setFilteredSousUniteType] = useState<SousUniteType>('tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFactureMenuId, setOpenFactureMenuId] = useState<string | null>(null);
  const factureButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [isSlideOverOpen, setIsSlideOverOpen] = useState(false);
  const [isPropertySlideOverOpen, setIsPropertySlideOverOpen] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Charger les propriétés depuis l'API
  const fetchProperties = async () => {
    try {
      const response = await fetch('/api/properties');
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des propriétés');
      }
      const data = await response.json();
      setProperties(data);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  // Recharger les données quand la fenêtre reprend le focus
  useEffect(() => {
    const handleFocus = () => {
      fetchProperties();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  // Transformer les données Prisma en format compatible avec l'interface Bien
  const biens = useMemo((): Bien[] => {
    return properties.map((property): Bien => {
      const hasUnits = property.units.length > 0;
      const occupiedUnits = property.units.filter((u) => u.tenant !== null);
      
      // Déterminer le type de bien en fonction du type de la première unité
      // On cherche d'abord une unité de type MAISON, IMMEUBLE, MAGASIN ou CANTINE
      const getBienType = (units: typeof property.units): 'maison' | 'magasin' | 'cantine' | 'immeuble' | 'appartement' => {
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
        nom: property.nom,
        type: getBienType(property.units),
        adresse: property.adresse,
        loyer: property.units.reduce((sum, u) => sum + u.prix, 0),
        statut: (occupiedUnits.length > 0 ? 'occupé' : 'libre') as 'occupé' | 'libre',
        occupant: occupiedUnits.length > 0 ? occupiedUnits[0].tenant?.nom : undefined,
        ownerName: property.ownerName,
        ownerPhone: property.ownerPhone,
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
            statut: unit.tenant ? (unit.tenant.statut === 'ACTIF' ? 'régulier' : unit.tenant.statut === 'EN_RETARD' ? 'en_retard' : 'préavis') : 'vacant',
            occupant: unit.tenant?.nom,
          };
        }),
      };
    });
  }, [properties]);

  const { biensParents, biensSimples } = useMemo(() => {
    const parents = biens.filter((bien) => bien.sousUnites && bien.sousUnites.length > 0);
    const simples = biens.filter((bien) => !bien.sousUnites || bien.sousUnites.length === 0);
    return { biensParents: parents, biensSimples: simples };
  }, [biens]);

  const filteredBiensParents = useMemo(() => {
    let filtered = biensParents;

    // Filtre par type de bien parent
    if (filteredType !== 'tous') {
      filtered = filtered.filter((bien) => bien.type === filteredType);
    }

    // Filtre par type de sous-unité
    if (filteredSousUniteType !== 'tous') {
      filtered = filtered.map((bien) => {
        if (!bien.sousUnites) return bien;
        const filteredSousUnites = bien.sousUnites.filter(
          (unite) => unite.type === filteredSousUniteType
        );
        return { ...bien, sousUnites: filteredSousUnites };
      }).filter((bien) => bien.sousUnites && bien.sousUnites.length > 0);
    }

    // Filtre par recherche
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((bien) => {
        const matchesBien = 
          bien.nom.toLowerCase().includes(query) ||
          bien.adresse.toLowerCase().includes(query);
        
        if (matchesBien) return true;

        // Chercher dans les sous-unités
        if (bien.sousUnites) {
          return bien.sousUnites.some(
            (unite) =>
              unite.nom.toLowerCase().includes(query) ||
              (unite.occupant && unite.occupant.toLowerCase().includes(query))
          );
        }
        return false;
      });

      // Filtrer aussi les sous-unités selon la recherche
      if (searchQuery.trim()) {
        filtered = filtered.map((bien) => {
          if (!bien.sousUnites) return bien;
          const query = searchQuery.toLowerCase();
          const filteredSousUnites = bien.sousUnites.filter(
            (unite) =>
              unite.nom.toLowerCase().includes(query) ||
              (unite.occupant && unite.occupant.toLowerCase().includes(query))
          );
          return { ...bien, sousUnites: filteredSousUnites };
        }).filter((bien) => bien.sousUnites && bien.sousUnites.length > 0);
      }
    }

    return filtered;
  }, [biensParents, filteredType, filteredSousUniteType, searchQuery]);

  const filteredBiensSimples = useMemo(() => {
    let filtered = biensSimples;

    // Filtre par type
    if (filteredType !== 'tous') {
      filtered = filtered.filter((bien) => bien.type === filteredType);
    }

    // Filtre par recherche
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (bien) =>
          bien.nom.toLowerCase().includes(query) ||
          bien.adresse.toLowerCase().includes(query) ||
          (bien.occupant && bien.occupant.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [biensSimples, filteredType, searchQuery]);

  const getTypeIcon = (type: 'maison' | 'magasin' | 'cantine' | 'immeuble' | 'appartement') => {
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

  const getTypeColor = (type: 'maison' | 'magasin' | 'cantine' | 'immeuble' | 'appartement') => {
    const colors: Record<string, string> = {
      maison: 'bg-blue-100 text-blue-600',
      magasin: 'bg-purple-100 text-purple-600',
      cantine: 'bg-orange-100 text-orange-600',
      appartement: 'bg-green-100 text-green-600',
      immeuble: 'bg-purple-100 text-purple-600',
    };
    return colors[type] || 'bg-gray-100 text-gray-600';
  };

  const filterOptions: { value: BienType; label: string; icon: React.ElementType }[] = [
    { value: 'tous', label: 'Tous', icon: Building2 },
    { value: 'maison', label: 'Maisons', icon: Home },
    { value: 'immeuble', label: 'Immeubles', icon: Building2 },
    { value: 'magasin', label: 'Magasins', icon: Store },
    { value: 'cantine', label: 'Cantines', icon: UtensilsCrossed },
  ];

  const sousUniteFilterOptions: { value: SousUniteType; label: string }[] = [
    { value: 'tous', label: 'Tous les types' },
    { value: 'appartement', label: 'Appartements' },
    { value: 'studio', label: 'Studios' },
    { value: 'chambre', label: 'Chambres' },
  ];

  const hasResults = filteredBiensParents.length > 0 || filteredBiensSimples.length > 0;

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 lg:ml-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0047AB]" />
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
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Mon Patrimoine</h1>
              <p className="text-gray-600">Gérez tous vos biens immobiliers</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSlideOverOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-[#0047AB] text-[#0047AB] font-medium hover:bg-[#0047AB] hover:text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter une sous-unité</span>
              </button>
              <button
                onClick={() => setIsPropertySlideOverOpen(true)}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors shadow-sm"
              >
                <Plus className="w-5 h-5" />
                <span>Ajouter un bien</span>
              </button>
            </div>
          </div>

          {/* Barre de recherche */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher par nom, adresse ou occupant..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent outline-none transition-all bg-white"
            />
          </div>

          {/* Filtres actifs */}
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Filtrer par type de bien</p>
              <div className="flex items-center gap-2 flex-wrap">
                {filterOptions.map((option) => {
                  const Icon = option.icon;
                  const isActive = filteredType === option.value;

                  return (
                    <button
                      key={option.value}
                      onClick={() => setFilteredType(option.value)}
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
            </div>

            {/* Filtre par type de sous-unité */}
            {(filteredType === 'tous' || filteredType === 'maison' || filteredType === 'immeuble') && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Filtrer par type de sous-unité</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {sousUniteFilterOptions.map((option) => {
                    const isActive = filteredSousUniteType === option.value;

                    return (
                      <button
                        key={option.value}
                        onClick={() => setFilteredSousUniteType(option.value)}
                        className={`
                          px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                          ${
                            isActive
                              ? 'bg-[#0047AB] text-white shadow-sm'
                              : 'bg-white text-gray-700 border border-gray-200 hover:border-[#0047AB] hover:text-[#0047AB]'
                          }
                        `}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Biens avec sous-unités (Parents) */}
          {filteredBiensParents.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-900">Biens avec sous-unités</h2>
              <div className="space-y-4">
                {filteredBiensParents.map((bien) => (
                  <ParentCard key={bien.id} bien={bien} />
                ))}
              </div>
            </div>
          )}

          {/* Biens simples */}
          {filteredBiensSimples.length > 0 && (
            <div className="space-y-4">
              {filteredBiensParents.length > 0 && (
                <h2 className="text-xl font-semibold text-gray-900">Autres biens</h2>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBiensSimples.map((bien) => {
                  const Icon = getTypeIcon(bien.type);

                  const handleFactureClick = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    setOpenFactureMenuId(openFactureMenuId === bien.id ? null : bien.id);
                  };

                  const getMenuPosition = () => {
                    const button = factureButtonRefs.current[bien.id];
                    if (button) {
                      const rect = button.getBoundingClientRect();
                      return {
                        top: rect.bottom + window.scrollY + 4,
                        left: rect.right + window.scrollX - 220,
                      };
                    }
                    return undefined;
                  };

                  return (
                    <div
                      key={bien.id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 relative overflow-hidden"
                    >
                      <div className="p-6">
                        {/* Header de la carte avec icône */}
                        <div className="flex items-start justify-between mb-4">
                          <div className={`p-3 rounded-lg ${getTypeColor(bien.type)}`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <div className="flex items-center gap-2">
                            {/* Bouton Facture */}
                            <button
                              ref={(el) => {
                                factureButtonRefs.current[bien.id] = el;
                              }}
                              onClick={handleFactureClick}
                              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                              aria-label="Générer la facture"
                            >
                              <Printer className="w-5 h-5 text-[#0047AB]" />
                            </button>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium ${
                                bien.statut === 'occupé'
                                  ? 'bg-green-100 text-green-800 border border-green-200'
                                  : 'bg-gray-100 text-gray-800 border border-gray-200'
                              }`}
                            >
                              {bien.statut === 'occupé' ? 'Occupé' : 'Vacant'}
                            </span>
                          </div>
                        </div>

                        {/* Menu Facture */}
                        {openFactureMenuId === bien.id && (
                          <FactureMenu
                            bienId={bien.id}
                            isOpen={true}
                            onClose={() => setOpenFactureMenuId(null)}
                            position={getMenuPosition()}
                          />
                        )}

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
                                <span className="font-medium">{bien.ownerName || 'Propriétaire non renseigné'}</span>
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
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                // Rediriger vers la page finances pour générer une nouvelle facture
                                router.push('/finances');
                              }}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0047AB] text-white text-sm font-medium hover:bg-[#003d8f] transition-colors"
                            >
                              <FileText className="w-4 h-4" />
                              <span>Facturer</span>
                            </button>
                            <Link
                              href={`/biens/${bien.id}`}
                              className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
                            >
                              Détails
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Message si aucun résultat */}
          {!hasResults && (
            <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
              <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun bien trouvé</h3>
              <p className="text-gray-600">
                {searchQuery
                  ? 'Aucun bien ne correspond à votre recherche.'
                  : 'Aucun bien de ce type dans votre patrimoine.'}
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Slide-over pour ajouter une sous-unité */}
      <SlideOver
        isOpen={isSlideOverOpen}
        onClose={() => setIsSlideOverOpen(false)}
        title="Ajouter une sous-unité"
      >
        <AddSousUniteForm
          onClose={() => setIsSlideOverOpen(false)}
          onSuccess={() => {
            fetchProperties();
          }}
        />
      </SlideOver>

      {/* Slide-over pour ajouter un bien */}
      <SlideOver
        isOpen={isPropertySlideOverOpen}
        onClose={() => setIsPropertySlideOverOpen(false)}
        title="Ajouter un bien"
      >
        <AddPropertyForm
          onClose={() => setIsPropertySlideOverOpen(false)}
          onSuccess={() => {
            fetchProperties();
          }}
        />
      </SlideOver>
    </div>
  );
}
