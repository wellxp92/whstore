import type { StoreThemeConfig } from '../lib/storeTheme.ts';
import { ThemeMotifIcon } from './ThemeMotifIcon.tsx';

export function HeroThemeScene({ theme }: { theme: StoreThemeConfig }) {
  const [m0, m1, m2, m3] = [
    theme.decorations[0] || theme.motif,
    theme.decorations[1] || 'gift',
    theme.decorations[2] || 'sparkles',
    theme.decorations[3] || m0Fallback(theme),
  ];

  return (
    <>
      {/* Delicate Hanging Accents along upper right */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:flex items-start gap-8 absolute top-0 right-10 lg:right-24 z-0 text-white/30"
      >
        <div className="flex flex-col items-center">
          <span className="w-px h-6 bg-white/25" />
          <ThemeMotifIcon motif={m2} className="w-6 h-6 text-white/40" />
        </div>
        <div className="flex flex-col items-center">
          <span className="w-px h-10 bg-white/20" />
          <ThemeMotifIcon motif={m3} className="w-5 h-5 text-white/35" />
        </div>
      </div>

      {/* Main Festive / Seasonal Illustration Cluster on Right Side */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-2 sm:right-8 lg:right-16 bottom-2 sm:bottom-3 z-0 flex items-end gap-1.5 sm:gap-3 text-white"
      >
        <ThemeMotifIcon
          motif={m1}
          className="w-7 h-7 sm:w-11 sm:h-11 opacity-30 sm:opacity-40 -mr-1 mb-0.5"
        />
        <ThemeMotifIcon
          motif={m0}
          className="w-14 h-14 sm:w-28 sm:h-28 md:w-32 md:h-32 opacity-25 sm:opacity-35"
        />
        <ThemeMotifIcon
          motif={m1}
          className="hidden sm:block w-12 h-12 md:w-14 md:h-14 opacity-40 mb-0.5"
        />
        <ThemeMotifIcon
          motif={m0}
          className="hidden md:block w-20 h-20 opacity-28"
        />
      </div>
    </>
  );
}

function m0Fallback(theme: StoreThemeConfig) {
  return theme.motif === 'pine' ? 'snowflake' : 'sparkles';
}

export function SeasonalWelcomeBand({ theme }: { theme: StoreThemeConfig }) {
  const d0 = theme.decorations[0] || theme.motif;
  const d1 = theme.decorations[1] || 'gift';
  const d2 = theme.decorations[2] || d0;

  return (
    <section className="wh-themed-soft-band">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-1.5 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-900">
          <span className="inline-flex items-center gap-1 wh-themed-accent-text shrink-0">
            <ThemeMotifIcon motif={d0} className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            <ThemeMotifIcon motif={d1} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
          <span>{theme.greetingTitle}</span>
        </div>

        <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs text-neutral-600">
          <span>{theme.greetingSubtitle}</span>
          <span className="hidden md:inline-flex items-center gap-1 wh-themed-accent-text opacity-85 shrink-0">
            <ThemeMotifIcon motif={d2} className="w-3.5 h-3.5" />
            <ThemeMotifIcon motif={d1} className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </section>
  );
}

export function CatalogThemeAccent({ theme }: { theme: StoreThemeConfig }) {
  const d0 = theme.decorations[0] || theme.motif;
  const d1 = theme.decorations[1] || 'gift';
  const d2 = theme.decorations[2] || 'sparkles';

  return (
    <div
      aria-hidden="true"
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border wh-themed-soft-band wh-themed-accent-text shrink-0"
    >
      <ThemeMotifIcon motif={d0} className="w-3.5 h-3.5" />
      <ThemeMotifIcon motif={d1} className="w-3.5 h-3.5" />
      <ThemeMotifIcon motif={d2} className="w-3 h-3 opacity-80" />
      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-800 ml-0.5">
        {theme.themeTitle}
      </span>
    </div>
  );
}

export function FooterThemeGarland({ theme }: { theme: StoreThemeConfig }) {
  const d0 = theme.decorations[0] || theme.motif;
  const d1 = theme.decorations[1] || 'gift';
  const d2 = theme.decorations[2] || 'sparkles';

  return (
    <div className="wh-themed-soft-band py-2.5 px-4">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 sm:gap-5 text-xs wh-themed-accent-text">
        <ThemeMotifIcon motif={d0} className="w-4 h-4 opacity-85" />
        <ThemeMotifIcon motif={d1} className="w-3.5 h-3.5 opacity-85" />
        <ThemeMotifIcon motif={d2} className="w-3 h-3 opacity-75" />
        <span className="text-[11px] font-medium tracking-wide text-neutral-700">
          {theme.badgeText}
        </span>
        <ThemeMotifIcon motif={d2} className="w-3 h-3 opacity-75" />
        <ThemeMotifIcon motif={d1} className="w-3.5 h-3.5 opacity-85" />
        <ThemeMotifIcon motif={d0} className="w-4 h-4 opacity-85" />
      </div>
    </div>
  );
}
