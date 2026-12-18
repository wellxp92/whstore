import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Palette,
  Power,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { getActiveServerSummary } from '../../lib/apiUrl.ts';
import {
  normalizeStoreThemeConfig,
  type StoreThemeConfig,
  type StoreThemeState,
} from '../../lib/storeTheme.ts';
import type { StoreSettingsRecord } from '../../types/wh.ts';
import { ThemeMotifIcon } from '../ThemeMotifIcon.tsx';

const THEME_SUGGESTIONS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Natal com Árvores e Presentinhos',
    prompt:
      'Natal elegante e acolhedor em verde pinho profundo e dourado suave com árvores de natal, presentinhos e enfeites natalinos',
  },
  {
    label: 'Ano Novo',
    prompt: 'Ano Novo sofisticado em off-white, champanhe e brilho sutil com estrelas e presentes',
  },
  {
    label: 'Dia das Mães',
    prompt: 'Dia das Mães delicado e acolhedor em rosé suave, flores, corações e presentinhos',
  },
  {
    label: 'Black Friday Sóbrio',
    prompt: 'Black Friday discreto em grafite escuro e ouro fosco elegante com diamantes e presentes',
  },
];

interface StoreThemePanelProps {
  onStatusChange?: (msg: string | null, isError?: boolean) => void;
}

function getCustomerShareUrl(): string {
  if (typeof window === 'undefined') return '';
  const summary = getActiveServerSummary();
  if (summary.apiBaseUrl) {
    return `${summary.apiBaseUrl}/#catalogo`;
  }
  const origin = window.location.origin;
  if (origin.includes('://ais-dev-')) {
    return `${origin.replace('://ais-dev-', '://ais-pre-')}/#catalogo`;
  }
  return `${origin}/#catalogo`;
}

export function StoreThemePanel({ onStatusChange }: StoreThemePanelProps) {
  const { apiFetch } = useAuth();

  const [enabled, setEnabled] = useState(false);
  const [savedPrompt, setSavedPrompt] = useState('');
  const [promptDraft, setPromptDraft] = useState('');
  const [theme, setTheme] = useState<StoreThemeConfig | null>(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const promptInputRef = useRef<HTMLTextAreaElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const customerLink = getCustomerShareUrl();

  const emitThemeUpdate = useCallback((state: StoreThemeState) => {
    window.dispatchEvent(new CustomEvent<StoreThemeState>('wh-store-theme-updated', { detail: state }));
  }, []);

  const loadThemeSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ settings: StoreSettingsRecord }>('/api/admin/settings');
      if (res.settings) {
        const nextEnabled = Boolean(res.settings.themeEnabled);
        const nextPrompt = res.settings.themePrompt || '';
        const nextTheme = res.settings.themeConfig ?? null;
        setEnabled(nextEnabled);
        setSavedPrompt(nextPrompt);
        setPromptDraft(nextPrompt);
        setTheme(nextTheme);
        emitThemeUpdate({
          enabled: nextEnabled,
          prompt: nextPrompt,
          theme: nextEnabled ? nextTheme : null,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao carregar tema da vitrine.',
      });
    } finally {
      setLoading(false);
    }
  }, [apiFetch, emitThemeUpdate]);

  useEffect(() => {
    loadThemeSettings();
  }, [loadThemeSettings]);

  const previewTheme =
    theme ||
    normalizeStoreThemeConfig(
      {
        themeTitle: 'Natal em Verde Pinho',
        badgeText: 'Coleção de Natal',
        announcementText: 'Frete grátis acima de R$ 200,00 · Presentes especiais para todo o Brasil',
        greetingTitle: 'Uma seleção acolhedora para presentear',
        greetingSubtitle: 'Prata 925 e Banho Ouro 18k com acabamento elegante.',
        motif: 'pine',
        decorations: ['pine', 'gift', 'ornament', 'snowflake'],
      },
      promptDraft
    );

  // Sync preview CSS custom properties via ref (keeps JSX free of inline style objects)
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    el.style.setProperty('--wh-preview-bar-bg', previewTheme.announcementBg);
    el.style.setProperty('--wh-preview-bar-text', previewTheme.announcementTextHex);
    el.style.setProperty('--wh-preview-hero-tint', previewTheme.heroTintHex);
    el.style.setProperty('--wh-preview-accent', previewTheme.accentHex);
    el.style.setProperty('--wh-preview-soft-bg', previewTheme.accentSoftBg);
    el.style.setProperty('--wh-preview-border-tint', previewTheme.borderTintHex);
  }, [previewTheme]);

  const report = (text: string | null, isError = false) => {
    if (text) {
      setFeedback({ type: isError ? 'error' : 'success', text });
    } else {
      setFeedback(null);
    }
    onStatusChange?.(text, isError);
  };

  const handleGenerateAndApply = async (activate = true) => {
    const cleanPrompt = promptDraft.trim();
    if (cleanPrompt.length < 3) {
      report(
        'Descreva como deseja o tema da vitrine (ex.: "Natal elegante com árvores e presentinhos").',
        true
      );
      promptInputRef.current?.focus();
      return;
    }

    setGenerating(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{
        enabled: boolean;
        prompt: string;
        theme: StoreThemeConfig;
      }>('/api/admin/settings/theme', {
        method: 'POST',
        body: JSON.stringify({ prompt: cleanPrompt, enabled: activate }),
      });
      setEnabled(res.enabled);
      setSavedPrompt(res.prompt);
      setPromptDraft(res.prompt);
      setTheme(res.theme);
      emitThemeUpdate({
        enabled: res.enabled,
        prompt: res.prompt,
        theme: res.enabled ? res.theme : null,
      });
      report(
        res.enabled
          ? `Tema "${res.theme.themeTitle}" aplicado à vitrine e aos links compartilhados!`
          : `Tema "${res.theme.themeTitle}" salvo e pronto para ativação.`
      );
    } catch (err) {
      report(err instanceof Error ? err.message : 'Não foi possível aplicar o tema agora.', true);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleEnabled = async () => {
    if (toggling || generating) return;

    if (!enabled && (!theme || (promptDraft.trim() && promptDraft.trim() !== savedPrompt.trim()))) {
      if (!promptDraft.trim()) {
        report('Escreva abaixo qual tema você gostaria de aplicar antes de ativar.', true);
        promptInputRef.current?.focus();
        return;
      }
      await handleGenerateAndApply(true);
      return;
    }

    const nextEnabled = !enabled;
    setToggling(true);
    setFeedback(null);
    try {
      const res = await apiFetch<{ settings: StoreSettingsRecord }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ themeEnabled: nextEnabled }),
      });
      const updatedEnabled = Boolean(res.settings?.themeEnabled);
      const updatedTheme = res.settings?.themeConfig ?? theme;
      setEnabled(updatedEnabled);
      if (updatedTheme) setTheme(updatedTheme);

      emitThemeUpdate({
        enabled: updatedEnabled,
        prompt: res.settings?.themePrompt ?? savedPrompt,
        theme: updatedEnabled ? updatedTheme : null,
      });

      report(
        updatedEnabled
          ? 'Tema da vitrine ativado! Os clientes já veem a ambientação e os detalhes no link.'
          : 'Tema da vitrine desativado. A loja voltou ao padrão clássico monocromático.'
      );
    } catch (err) {
      report(err instanceof Error ? err.message : 'Erro ao alternar status do tema.', true);
    } finally {
      setToggling(false);
    }
  };

  const handleCopyCustomerLink = async () => {
    if (!customerLink) return;
    try {
      await navigator.clipboard.writeText(customerLink);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      report('Não foi possível copiar o link automaticamente.', true);
    }
  };

  const shareWhatsAppHref = (() => {
    const inviteText =
      enabled && theme
        ? `✨ *${theme.badgeText} — WH Store*\n${theme.greetingTitle}. Confira nossa vitrine especial de joias e acessórios:\n${customerLink}`
        : `Confira o catálogo oficial da WH Store Joias & Acessórios:\n${customerLink}`;
    return `https://wa.me/?text=${encodeURIComponent(inviteText)}`;
  })();

  const d0 = previewTheme.decorations?.[0] || previewTheme.motif;
  const d1 = previewTheme.decorations?.[1] || 'gift';
  const d2 = previewTheme.decorations?.[2] || 'ornament';

  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-6 space-y-5">
      {/* Header + Activate/Deactivate Primary Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-amber-600 shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold text-zinc-950">
              Tema Sazonal da Vitrine
            </h2>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                enabled
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-zinc-100 border-zinc-200 text-zinc-600'
              }`}
            >
              {enabled ? 'Ativado' : 'Desativado'}
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            Personalize a vitrine e os links enviados aos clientes com decorações delicadas (árvores, presentinhos, corações) sem exageros visuais.
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleEnabled}
          disabled={loading || toggling || generating}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0 border ${
            enabled
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
              : 'bg-zinc-950 hover:bg-zinc-800 text-white border-zinc-950'
          }`}
        >
          {toggling ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Power className="h-3.5 w-3.5" />
          )}
          <span>{enabled ? 'Desativar Tema' : 'Ativar Tema'}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' && (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Theme Prompt Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="wh-store-theme-prompt"
              className="block text-xs font-medium text-zinc-700"
            >
              Descreva qual tema você gostaria na vitrine
            </label>
            <textarea
              ref={promptInputRef}
              id="wh-store-theme-prompt"
              rows={3}
              value={promptDraft}
              onChange={(e) => setPromptDraft(e.target.value)}
              placeholder="Ex.: Natal elegante com árvores de natal, presentinhos na tela, verde pinho e dourado suave..."
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none focus:border-zinc-950 resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-zinc-500">
              Sugestões rápidas (clique para preencher):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {THEME_SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setPromptDraft(s.prompt)}
                  className="px-2.5 py-1 rounded-md border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-[11px] font-medium text-zinc-700 cursor-pointer transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleGenerateAndApply(true)}
              disabled={loading || generating || toggling}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wand2 className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>
                {generating ? 'Preparando ambientação...' : 'Aplicar e Ativar na Vitrine'}
              </span>
            </button>

            {theme && promptDraft.trim() !== savedPrompt.trim() && promptDraft.trim().length >= 3 && (
              <button
                type="button"
                onClick={() => handleGenerateAndApply(enabled)}
                disabled={loading || generating || toggling}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>Atualizar sem alterar status</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Compact Preview */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="font-medium">Pré-visualização Sutil</span>
            <span className="font-mono">{previewTheme.themeTitle}</span>
          </div>

          <div
            ref={previewRef}
            className="wh-theme-preview rounded-xl border border-zinc-200 overflow-hidden shadow-2xs"
          >
            {/* Mini Top Announcement Bar */}
            <div className="wh-preview-bar px-3 py-1.5 text-[10px] font-medium flex items-center justify-center gap-1.5 text-center">
              <ThemeMotifIcon motif={d0} className="w-3 h-3 shrink-0 opacity-90" />
              <span className="truncate">{previewTheme.announcementText}</span>
              <ThemeMotifIcon motif={d1} className="w-3 h-3 shrink-0 opacity-90" />
            </div>

            {/* Mini Hero Strip with Decorative Scene */}
            <div className="wh-preview-hero relative overflow-hidden px-4 py-3.5 text-white flex items-center justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest opacity-90 font-semibold">
                  <ThemeMotifIcon motif={d0} className="w-3 h-3" />
                  <span className="truncate">{previewTheme.badgeText}</span>
                </div>
                <p className="font-serif text-sm font-bold leading-snug">
                  WH Store · Joias &amp; Acessórios
                </p>
              </div>
              <div aria-hidden="true" className="flex items-end gap-1 opacity-45 shrink-0">
                <ThemeMotifIcon motif={d1} className="w-5 h-5" />
                <ThemeMotifIcon motif={d0} className="w-9 h-9" />
                <ThemeMotifIcon motif={d2} className="w-4 h-4 self-start" />
              </div>
            </div>

            {/* Mini Welcoming Band */}
            <div className="wh-preview-band px-3.5 py-2.5 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="wh-preview-accent inline-flex items-center gap-1 shrink-0">
                  <ThemeMotifIcon motif={d0} className="w-3.5 h-3.5" />
                  <ThemeMotifIcon motif={d1} className="w-3.5 h-3.5" />
                </span>
                <p className="text-[11px] font-semibold text-zinc-900 truncate">
                  {previewTheme.greetingTitle}
                </p>
              </div>
              <p className="text-[10px] text-zinc-600 line-clamp-2">
                {previewTheme.greetingSubtitle}
              </p>
            </div>

            {/* Color Swatches */}
            <div className="px-3.5 py-2 bg-white border-t border-zinc-100 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
              <span>Elementos &amp; Paleta</span>
              <div className="flex items-center gap-1.5">
                <span
                  title={`Barra: ${previewTheme.announcementBg}`}
                  className="wh-preview-swatch-bg w-3.5 h-3.5 rounded-full border border-zinc-300"
                />
                <span
                  title={`Destaque: ${previewTheme.accentHex}`}
                  className="wh-preview-swatch-accent w-3.5 h-3.5 rounded-full border border-zinc-300"
                />
                <span
                  title={`Fundo suave: ${previewTheme.accentSoftBg}`}
                  className="wh-preview-swatch-soft w-3.5 h-3.5 rounded-full border"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Shareable Customer Link Bar */}
      {customerLink && (
        <div className="pt-3 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-zinc-900">
              Link da Vitrine Temática para Clientes
            </p>
            <p className="text-[11px] font-mono text-zinc-500 truncate">{customerLink}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCustomerLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-800 cursor-pointer transition-colors"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Link copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar Link</span>
                </>
              )}
            </button>
            <a
              href={shareWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Enviar no WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
