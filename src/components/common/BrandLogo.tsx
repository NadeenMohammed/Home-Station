import { Link } from 'react-router-dom';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official Home Station Logo Image
 */
export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-11 sm:h-12' : size === 'lg' ? 'h-16' : 'h-14';

  return (
    <Link
      to="/"
      className={`inline-flex items-center select-none group shrink-0 ${className}`}
      aria-label="Home Station - For Bedding and Linens"
    >
      <img
        src="/images/home-station-logo.jpg"
        alt="Home Station - For Bedding and Linens"
        className={`${heightClass} w-auto rounded-xl object-contain shadow-xs transition-transform duration-300 group-hover:scale-[1.03]`}
      />
    </Link>
  );
}
