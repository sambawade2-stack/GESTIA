'use client';

interface XOFIconProps {
  className?: string;
  size?: number;
}

function XOFIcon({ className = '', size = 24 }: XOFIconProps) {
  return (
    <span 
      className={`font-bold ${className || 'text-[#0047AB]'}`}
      style={{ fontSize: `${size}px`, lineHeight: '1' }}
    >
      XOF
    </span>
  );
}

// Ajouter displayName pour faciliter la détection
XOFIcon.displayName = 'XOFIcon';

export default XOFIcon;

