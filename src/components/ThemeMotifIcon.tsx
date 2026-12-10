import { Gem, Heart, Leaf, Moon, Ribbon, Sparkles, Star, Sun } from 'lucide-react';
import type { StoreThemeMotif } from '../lib/storeTheme.ts';

interface ThemeMotifIconProps {
  motif?: StoreThemeMotif | string | null;
  className?: string;
}

export function ThemeMotifIcon({ motif, className = 'w-4 h-4' }: ThemeMotifIconProps) {
  switch (motif) {
    case 'pine':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 2.5L12.7 4L14.2 4.2L13.1 5.2L13.4 6.7L12 5.9L10.6 6.7L10.9 5.2L9.8 4.2L11.3 4L12 2.5Z" fill="currentColor" fillOpacity={0.25} />
          <path
            d="M12 6.8L7.5 11.8H10.2L6.2 15.8H9.5L5.2 19.5H18.8L14.5 15.8H17.8L13.8 11.8H16.5L12 6.8Z"
            fill="currentColor"
            fillOpacity={0.14}
          />
          <path d="M12 19.5V22" />
          <path d="M9.8 22H14.2" />
          <circle cx="10.5" cy="14" r="0.7" fill="currentColor" />
          <circle cx="13.5" cy="17.2" r="0.7" fill="currentColor" />
        </svg>
      );
    case 'gift':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect
            x="3.5"
            y="8.5"
            width="17"
            height="3.5"
            rx="0.8"
            fill="currentColor"
            fillOpacity={0.16}
          />
          <path
            d="M5 12H19V20C19 20.6 18.6 21 18 21H6C5.4 21 5 20.6 5 20V12Z"
            fill="currentColor"
            fillOpacity={0.1}
          />
          <path d="M12 8.5V21" />
          <path d="M12 8.5C12 6.2 10.2 4.5 8.5 4.5C7.1 4.5 6.4 5.5 6.4 6.5C6.4 7.7 7.6 8.5 9.8 8.5H12Z" />
          <path d="M12 8.5C12 6.2 13.8 4.5 15.5 4.5C16.9 4.5 17.6 5.5 17.6 6.5C17.6 7.7 16.4 8.5 14.2 8.5H12Z" />
        </svg>
      );
    case 'ornament':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 2V5.5" />
          <rect x="9.5" y="5.5" width="5" height="2" rx="0.6" />
          <circle cx="12" cy="14.5" r="6.8" fill="currentColor" fillOpacity={0.12} />
          <path d="M6.3 13.2C8.2 14.5 10.1 14.5 12 13.2C13.9 11.9 15.8 11.9 17.7 13.2" />
          <path d="M7.2 17.5C8.8 16.6 10.4 16.6 12 17.5C13.6 18.4 15.2 18.4 16.8 17.5" />
        </svg>
      );
    case 'snowflake':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 2V22" />
          <path d="M3.34 7L20.66 17" />
          <path d="M20.66 7L3.34 17" />
          <path d="M9.5 4.5L12 7L14.5 4.5" />
          <path d="M9.5 19.5L12 17L14.5 19.5" />
          <path d="M5 10L8 9.2L7.2 6.2" />
          <path d="M19 14L16 14.8L16.8 17.8" />
        </svg>
      );
    case 'flower':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="2.2" fill="currentColor" fillOpacity={0.25} />
          <path d="M12 9.8C10.5 7.2 10.5 4.5 12 3.5C13.5 4.5 13.5 7.2 12 9.8Z" fill="currentColor" fillOpacity={0.12} />
          <path d="M12 14.2C10.5 16.8 10.5 19.5 12 20.5C13.5 19.5 13.5 16.8 12 14.2Z" fill="currentColor" fillOpacity={0.12} />
          <path d="M9.8 12C7.2 10.5 4.5 10.5 3.5 12C4.5 13.5 7.2 13.5 9.8 12Z" fill="currentColor" fillOpacity={0.12} />
          <path d="M14.2 12C16.8 10.5 19.5 10.5 20.5 12C19.5 13.5 16.8 13.5 14.2 12Z" fill="currentColor" fillOpacity={0.12} />
        </svg>
      );
    case 'star':
      return <Star className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'heart':
      return <Heart className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'leaf':
      return <Leaf className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'diamond':
      return <Gem className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'ribbon':
      return <Ribbon className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'sparkles':
    default:
      return <Sparkles className={className} strokeWidth={1.6} aria-hidden="true" />;
  }
}
