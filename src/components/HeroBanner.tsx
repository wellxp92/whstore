import React from 'react';
import { ArrowDown } from 'lucide-react';
import type { StoreThemeConfig } from '../lib/storeTheme.ts';
import { BannerConfig } from '../types.ts';
import { FALLBACK_BANNER_IMAGE } from '../services/storage.ts';
import { HeroThemeScene } from './ThemeDecorations.tsx';
import { ThemeMotifIcon } from './ThemeMotifIcon.tsx';

interface HeroBannerProps {
  banner: BannerConfig;
  onExploreClick: () => void;
  activeTheme?: StoreThemeConfig | null;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ banner, onExploreClick, activeTheme }) => {
  const bannerImageSrc =
    banner?.image && banner.image.trim() ? banner.image : FALLBACK_BANNER_IMAGE;

  return (
    <section className="relative overflow-hidden bg-black text-white">
      {/* Background Image with Black & White overlay filter */}
      <div className="absolute inset-0 z-0">
        <img
          src={bannerImageSrc}
          alt={banner?.title || 'Banner Coleção WH Store'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center grayscale contrast-110 opacity-40 scale-102 transition-transform duration-700 ease-out"
          onError={(e) => {
            (e.target as HTMLImageElement).src = FALLBACK_BANNER_IMAGE;
          }}
        />
        <div
          className={`absolute inset-0 ${
            activeTheme
              ? 'wh-themed-hero-overlay'
              : 'bg-linear-to-r from-black/90 via-black/75 to-black/60'
          }`}
        />
      </div>

      {/* Layered seasonal decorative illustration scene (trees, gifts, ornaments) */}
      {activeTheme && <HeroThemeScene theme={activeTheme} />}

      {/* Compact Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-10 md:py-12">
        <div className="max-w-xl">
          {/* Subtitle Badge */}
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 rounded-full border text-white text-[9px] sm:text-xs font-semibold tracking-widest uppercase mb-1.5 sm:mb-2.5 backdrop-blur-xs ${
              activeTheme ? 'wh-themed-hero-badge' : 'bg-white/10 border-white/20'
            }`}
          >
            {activeTheme && (
              <ThemeMotifIcon motif={activeTheme.motif} className="w-3 h-3 opacity-90 shrink-0" />
            )}
            <span>{activeTheme?.badgeText || banner.subtitle || 'Coleção Exclusiva'}</span>
          </div>

          {/* Title */}
          <h1 className="font-serif text-lg sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-snug mb-1.5 sm:mb-2">
            {banner.title || 'Elegância e Sofisticação'}
          </h1>

          {/* Concise Description */}
          {banner.description && (
            <p className="text-[11px] sm:text-sm text-neutral-300 font-light line-clamp-2 sm:line-clamp-none mb-3 sm:mb-4 max-w-md">
              {banner.description}
            </p>
          )}

          {/* Compact CTA Button */}
          <div>
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-1.5 sm:px-5 sm:py-2.5 rounded-full bg-white hover:bg-neutral-200 text-black font-semibold text-[11px] sm:text-sm tracking-wide transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <span>Ver Produtos</span>
              <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
