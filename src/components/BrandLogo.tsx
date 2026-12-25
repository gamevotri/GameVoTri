import type {FC} from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Tactile red arcade button emblem with a deadpan "vô tri" expression,
 * built to match /public/favicon.svg pixel-for-pixel.
 */
export const BrandMark: FC<BrandMarkProps> = ({className = 'w-9 h-9'}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="60" height="60" rx="16" fill="#1a1917" />
    <rect x="6" y="6" width="52" height="52" rx="12.5" fill="#f6f4ef" />
    <ellipse cx="32" cy="45.5" rx="22" ry="9.5" fill="#1a1917" />
    <ellipse cx="32" cy="43" rx="19.5" ry="7.8" fill="#e5e0d4" />
    <path
      d="M13 31 C13 18.5 21.5 11 32 11 C42.5 11 51 18.5 51 31 L51 39.5 C51 45.2 42.5 49 32 49 C21.5 49 13 45.2 13 39.5 Z"
      fill="#b83217"
    />
    <ellipse cx="32" cy="28.5" rx="19" ry="15" fill="#e04626" />
    <path
      d="M18.5 23.5 C20.8 18 26.2 16.2 31.8 16.6"
      stroke="#ff9c7d"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <circle cx="25" cy="29.5" r="3" fill="#1a1917" />
    <circle cx="39" cy="29.5" r="3" fill="#1a1917" />
    <circle cx="24" cy="28.4" r="1" fill="#fffaf3" />
    <circle cx="38" cy="28.4" r="1" fill="#fffaf3" />
    <rect x="28" y="34.8" width="8" height="2.8" rx="1.4" fill="#1a1917" />
  </svg>
);

interface BrandLogoProps {
  size?: 'header' | 'footer';
  className?: string;
}

export const BrandLogo: FC<BrandLogoProps> = ({size = 'header', className = ''}) => {
  const isFooter = size === 'footer';
  return (
    <span className={`inline-flex items-center ${isFooter ? 'gap-2' : 'gap-2.5'} whitespace-nowrap shrink-0 ${className}`}>
      <BrandMark
        className={
          isFooter
            ? 'w-6 h-6'
            : 'w-9 h-9 transition-transform duration-150 ease-out group-hover:-translate-y-0.5 group-hover:-rotate-3 group-active:translate-y-0 group-active:scale-95'
        }
      />
      <span
        className={`font-display font-bold tracking-tight text-ink ${
          isFooter ? 'text-sm' : 'text-[21px] leading-none'
        }`}
      >
        Game{' '}
        <span className={isFooter ? 'text-ink' : 'text-accent'}>Vô Tri</span>
      </span>
    </span>
  );
};
