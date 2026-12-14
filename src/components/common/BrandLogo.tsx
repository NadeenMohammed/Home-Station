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
  const sizeClasses =
    variant === 'dark'
      ? 'h-20 sm:h-24 w-52 sm:w-60 object-cover object-center'
      : size === 'sm'
        ? 'h-9 sm:h-11 w-auto object-contain rounded-xl'
        : size === 'lg'
          ? 'h-14 sm:h-16 w-auto object-contain rounded-xl'
          : 'h-10 sm:h-12 lg:h-14 w-auto object-contain rounded-xl';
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
        className={`${sizeClasses} transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    </Link>
  );
}
