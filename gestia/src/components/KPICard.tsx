'use client';

import { TrendingUp, AlertCircle, PieChart } from 'lucide-react';
import { useEffect, useRef, memo } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: string;
  type?: 'revenus' | 'impayes' | 'occupation';
  percentage?: number;
}

function KPICard({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  type,
  percentage 
}: KPICardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (type === 'occupation' && canvasRef.current && percentage !== undefined) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = 80;
      const centerX = size / 2;
      const centerY = size / 2;
      const radius = 35;
      const lineWidth = 8;

      // Clear canvas
      ctx.clearRect(0, 0, size, size);

      // Background circle
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = lineWidth;
      ctx.stroke();

      // Progress circle
      const progress = percentage / 100;
      ctx.beginPath();
      ctx.arc(
        centerX,
        centerY,
        radius,
        -Math.PI / 2,
        -Math.PI / 2 + 2 * Math.PI * progress
      );
      ctx.strokeStyle = '#0047AB';
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }, [type, percentage]);

  // Vérifier si c'est XOFIcon (composant personnalisé)
  const isXOFIcon = (Icon as any).displayName === 'XOFIcon' || (typeof Icon === 'function' && (Icon as any).name === 'XOFIcon');
  
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow relative">
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-lg bg-[#0047AB]/10 ${isXOFIcon ? 'flex items-center justify-center' : ''}`}>
          {isXOFIcon ? (
            <Icon size={24} className="text-[#0047AB]" />
          ) : (
            <Icon className="w-6 h-6 text-[#0047AB]" />
          )}
        </div>
        {type === 'occupation' && (
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={80}
              height={80}
              className="block"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-semibold text-gray-600">{percentage}%</span>
            </div>
          </div>
        )}
      </div>
      
      <div className="space-y-1">
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <div className="flex items-baseline gap-2">
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {trend && (
            <span className="text-sm font-medium text-green-600 flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              {trend}
            </span>
          )}
        </div>
      </div>

      {type === 'impayes' && (
        <div className="mt-4">
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className="bg-red-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((percentage || 0) / 100 * 100, 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">Niveau d'alerte: {Math.round(percentage || 0)}%</p>
        </div>
      )}
    </div>
  );
}

export default memo(KPICard);
