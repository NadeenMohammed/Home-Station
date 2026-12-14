import { Link } from 'react-router-dom';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official Home Station Logo Image
 * - light variant (for light/glass headers): transparent PNG with Navy & Gold lettering
 * - dark variant (for Navy footer & Admin sidebar): Navy background logo with White & Gold lettering
 */
export function BrandLogo({ variant = 'light', size = 'md', className = '' }: BrandLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-11 sm:h-12' : size === 'lg' ? 'h-16' : 'h-14';
  const src =
    variant === 'dark'
      ? '/images/home-station-logo.jpg'
      : '/images/home-station-logo.png';

  return (
    <Link
      to="/"
      className={`inline-flex items-center select-none group shrink-0 ${className}`}
      aria-label="Home Station - For Bedding and Linens"
    >
      <img
        src={src}
        alt="Home Station - For Bedding and Linens"
        className={`${heightClass} w-auto rounded-xl object-contain transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    </Link>
  );
}
