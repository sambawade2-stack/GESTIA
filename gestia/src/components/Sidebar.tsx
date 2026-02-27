'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Users,
  Settings,
  Menu,
  X,
  AlertTriangle,
  Sparkles,
  LogOut
} from 'lucide-react';
import XOFIcon from '@/components/XOFIcon';
import { useState, useEffect } from 'react';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
  { icon: Building2, label: 'Parc Immobilier', href: '/biens' },
  { icon: Users, label: 'Occupants', href: '/occupants' },
  { icon: XOFIcon, label: 'Finances', href: '/finances' },
  { icon: AlertTriangle, label: 'Impayés', href: '/impayes' },
  { icon: Settings, label: 'Paramètres', href: '/parametres' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [agencyName, setAgencyName] = useState('GESTIA');
  const [mounted, setMounted] = useState(false);

  // Charger le nom de l'agence depuis l'API et marquer le composant comme monté
  useEffect(() => {
    async function fetchAgencyName() {
      try {
        const response = await fetch('/api/agency-config');
        if (response.ok) {
          const data = await response.json();
          setAgencyName(data.agencyName || 'GESTIA');
        }
      } catch (error) {
        console.error('Erreur lors de la récupération du nom de l\'agence:', error);
      }
    }
    fetchAgencyName();
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    // Appeler l'API de logout pour supprimer les cookies
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
    // Rediriger vers la page de login
    router.push('/login');
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-3 rounded-xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border border-gray-100"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        aria-label="Toggle menu"
      >
        {isMobileOpen ? (
          <X className="w-5 h-5 text-gray-700" />
        ) : (
          <Menu className="w-5 h-5 text-gray-700" />
        )}
      </button>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 h-full w-64 bg-gradient-to-b from-white to-gray-50/50 
          border-r border-gray-200/60 backdrop-blur-sm z-40
          transform transition-transform duration-300 ease-in-out
          shadow-xl lg:shadow-2xl
          lg:translate-x-0
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Logo Section - Modern Design */}
          <div className="h-24 flex items-center justify-between px-6 border-b border-gray-200/60 bg-gradient-to-r from-[#0047AB]/5 to-transparent">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-[#0047AB] to-[#0066FF] rounded-xl blur-sm opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative bg-gradient-to-br from-[#0047AB] to-[#0066FF] p-2.5 rounded-xl shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="flex flex-col">
                <h1 className="text-xl font-bold bg-gradient-to-r from-[#0047AB] to-[#0066FF] bg-clip-text text-transparent group-hover:from-[#0066FF] group-hover:to-[#0047AB] transition-all duration-300">
                  {agencyName}
                </h1>
                <p className="text-xs text-gray-500 font-medium">Gestion Immobilière</p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = mounted && pathname === item.href;
              const isXOFIcon = Icon.name === 'XOFIcon' || Icon.displayName === 'XOFIcon';

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  suppressHydrationWarning
                  className={`
                    group relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                    ${
                      isActive
                        ? 'bg-gradient-to-r from-[#0047AB] to-[#0066FF] text-white shadow-lg shadow-[#0047AB]/25 scale-[1.02]'
                        : 'text-gray-700 hover:bg-gray-100/80 hover:text-[#0047AB] hover:scale-[1.01]'
                    }
                  `}
                >
                  {/* Active indicator */}
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r-full shadow-sm"></div>
                  )}
                  
                  {isXOFIcon ? (
                    <Icon size={20} className={`transition-transform duration-300 ${isActive ? 'scale-110 text-white' : 'group-hover:scale-110 text-[#0047AB]'}`} />
                  ) : (
                    <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                  )}
                  <span className={`font-semibold text-sm ${isActive ? 'text-white' : 'group-hover:text-[#0047AB]'}`}>
                    {item.label}
                  </span>
                  
                  {/* Hover effect */}
                  {!isActive && (
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#0047AB]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200/60 space-y-3">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="font-medium">Système actif</span>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 text-red-600 hover:bg-red-50 p-3 rounded-lg transition-all duration-200 text-sm font-medium hover:scale-[1.02] border border-red-100 hover:border-red-200"
            >
              <LogOut className="w-5 h-5" />
              Déconnexion
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

