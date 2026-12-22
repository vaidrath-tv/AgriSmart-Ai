import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md';
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showWordmark = true,
}) => {
  const iconSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';
  const primaryColor = variant === 'light' ? '#FFFFFF' : '#143D22';
  const leafColor = variant === 'light' ? '#7AD37F' : '#3E8E41';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <img
        src="/assets/agrismart-logo.png"
        alt={showWordmark ? '' : 'AgriSmart AI'}
        aria-hidden={showWordmark ? true : undefined}
        className={`${iconSize} shrink-0 object-contain rounded-[22%] ${
          variant === 'dark' ? 'ring-1 ring-[#D4E1D2]/80 shadow-xs' : ''
        }`}
      />
      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight ${textSize}`}
          style={{ color: primaryColor }}
        >
          AgriSmart <span style={{ color: leafColor }}>AI</span>
        </span>
      )}
    </span>
  );
};
