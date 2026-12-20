import React from 'react';
import { BRAND } from '../../config/brand';

interface BrandLogoProps {
  variant?: 'full' | 'compact' | 'icon';
  tone?: 'light' | 'dark';
  subtitle?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * SB Khush — Obsidian Luxe Signature Mark.
 * Deep Obsidian architectural tile framed with a muted burnished-gold hairline,
 * sculpted ivory monogram, and controlled electric jade precision dot.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  tone = 'dark',
  subtitle,
  className = '',
  size = 'md',
}) => {
  const iconDim =
    size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : size === 'sm'
        ? 'w-8 h-8 rounded-lg'
        : 'w-9 h-9 rounded-lg';
  const titleSize =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-[17px]';

  const textColor = tone === 'light' ? 'text-[#F4EFE6]' : 'text-[#111317] dark:text-[#F4EFE6]';
  const accentColor = tone === 'light' ? 'text-[#C9A76A]' : 'text-[#9A793E] dark:text-[#C9A76A]';
  const subColor = tone === 'light' ? 'text-[#A3A8B2]' : 'text-[#545861] dark:text-[#A3A8B2]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${iconDim} relative inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#0E1116] ring-1 ring-[#C9A76A]/45 shadow-sm`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="w-[82%] h-[82%]" fill="none">
          <rect
            x="5"
            y="5"
            width="54"
            height="54"
            rx="10"
            stroke="#C9A76A"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <path
            d="M21 22.8C21 18.2 25.2 15 31.4 15C37 15 40.9 17.5 41.5 21.4H35.3C34.8 19.9 33.4 19.1 31.4 19.1C28.8 19.1 27.1 20.3 27.1 22.1C27.1 24 29.1 24.8 32.9 25.6C38.4 26.8 42.3 28.7 42.3 34.3C42.3 39.6 37.8 43.2 31.1 43.2C24.8 43.2 20.5 40.1 20 35.4H26.3C26.8 37.6 28.6 38.9 31.3 38.9C34.3 38.9 36.1 37.5 36.1 35.3C36.1 33.1 34.1 32.2 30 31.4C24.8 30.2 21 28.2 21 22.8Z"
            fill="#F4EFE6"
          />
          <circle cx="45.5" cy="18.5" r="3.6" fill="#149B78" />
          <path
            d="M18.5 48.5H45.5"
            stroke="#C9A76A"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      </span>

      {variant !== 'icon' && (
        <span className="flex flex-col leading-none text-left">
          <span className={`${titleSize} font-display font-bold tracking-[-0.02em] ${textColor}`}>
            <span>SB </span>
            <span className={accentColor}>Khush</span>
          </span>
          {variant === 'full' && subtitle && (
            <span className={`text-[10px] font-medium tracking-[0.06em] mt-1 ${subColor}`}>
              {subtitle}
            </span>
          )}
          {variant === 'compact' && subtitle && (
            <span className={`text-[9px] font-semibold tracking-[0.1em] uppercase mt-1 ${subColor}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
      <span className="sr-only">{BRAND.name}</span>
    </span>
  );
};
