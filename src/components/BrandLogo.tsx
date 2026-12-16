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
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';
  const primaryColor = variant === 'light' ? '#FFFFFF' : '#143D22';
  const leafColor = variant === 'light' ? '#7AD37F' : '#3E8E41';
  const dropColor = variant === 'light' ? '#CBE7D0' : '#1E5631';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="8"
          stroke={variant === 'light' ? 'rgba(255,255,255,0.22)' : '#D4E1D2'}
          strokeWidth="1.5"
          fill={variant === 'light' ? 'rgba(255,255,255,0.06)' : '#F2F7F1'}
        />
        {/* Precision water droplet */}
        <path
          d="M18 7.5C18 7.5 11.5 15.2 11.5 20.3C11.5 23.95 14.4 26.8 18 26.8C21.6 26.8 24.5 23.95 24.5 20.3C24.5 15.2 18 7.5 18 7.5Z"
          fill={dropColor}
          fillOpacity={variant === 'light' ? '0.28' : '0.14'}
          stroke={dropColor}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Rising botanical leaf vein inside droplet */}
        <path
          d="M18 26.2V16.8M18 21.5C18 19.2 19.8 17.4 22.2 17.2C22 19.6 20.2 21.5 18 21.5ZM18 19.6C18 17.9 16.5 16.5 14.5 16.3C14.7 18.2 16.1 19.6 18 19.6Z"
          stroke={leafColor}
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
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
