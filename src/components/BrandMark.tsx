import React from 'react';

interface BrandMarkProps {
  brandName?: string;
  logoUrl?: string;
  light?: boolean;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  brandName = 'JANNOR',
  logoUrl,
  light = false,
  className = '',
}) => {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={brandName}
        referrerPolicy="no-referrer"
        className={`h-8 w-auto object-contain ${className}`}
      />
    );
  }

  return (
    <span
      className={`font-editorial font-semibold tracking-[0.18em] uppercase whitespace-nowrap shrink-0 ${
        light ? 'text-[#FFFCF7]' : 'text-[#2B211D]'
      } ${className}`}
    >
      {brandName}
    </span>
  );
};
