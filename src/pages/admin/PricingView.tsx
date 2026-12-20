import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Loader2,
  Save,
  Search,
} from 'lucide-react';
import { ProductImage } from '../../components/ProductImage.tsx';
import {
  FadeInItem,
  TableSkeleton,
  TopProgressBar,
} from '../../components/admin/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useAdminAutoRefresh } from '../../hooks/useAdminAutoRefresh.ts';
import {
  OPERATIONAL_COST_BRL,
  PAYMENT_FEE_RATE,
  calculateProductPricingMetrics,
} from '../../lib/pricing.ts';
import type { ProductRecord } from '../../types/wh.ts';
import { formatBRL } from '../../utils/format.ts';

interface RowDraft {
  costPrice: string;
  salePrice: string;
}

type PricingFilter = 'all' | 'missing_cost' | 'below_suggested' | 'in_catalog';

function parseDraftNumber(raw: string): number {
  const normalized = String(raw || '')
    .trim()
    .replace(',', '.');
  if (!normalized) return 0;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

function toInputValue(value: number): string {
  return value > 0 ? value.toFixed(2) : '';
}

export function PricingView() {
  const { apiFetch } = useAuth();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [drafts, setDrafts] = useState<Record<number, RowDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [savedNoticeId, setSavedNoticeId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState<PricingFilter>('all');

  const loadProducts = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await apiFetch<{ products: ProductRecord[] }>('/api/admin/products');
        setProducts(res.products);
        setDrafts((prev) => {
          const next: Record<number, RowDraft> = {};
          for (const p of res.products) {
            const existing = prev[p.id];
            if (silent && existing) {
              next[p.id] = existing;
            } else {
              next[p.id] = {
                costPrice: toInputValue(p.costPrice),
                salePrice: toInputValue(p.salePrice),
              };
            }
          }
          return next;
        });
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar produtos para precificação.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    loadProducts(false);
  }, [loadProducts]);

  useAdminAutoRefresh(() => loadProducts(true));

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      set.add((p.stockCategory || p.category).trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [products]);

  const isRowDirty = useCallback(
    (p: ProductRecord) => {
      const d = drafts[p.id];
      if (!d) return false;
      const draftCost = Number(parseDraftNumber(d.costPrice).toFixed(2));
      const draftSale = Number(parseDraftNumber(d.salePrice).toFixed(2));
      return (
        Math.abs(draftCost - Number(p.costPrice.toFixed(2))) >= 0.01 ||
        Math.abs(draftSale - Number(p.salePrice.toFixed(2))) >= 0.01
      );
    },
    [drafts]
  );

  const dirtyProducts = useMemo(
    () => products.filter((p) => isRowDirty(p)),
    [products, isRowDirty]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const cat = (p.stockCategory || p.category).trim();
      if (categoryFilter !== 'Todas' && cat !== categoryFilter) return false;

      const d = drafts[p.id];
      const cost = d ? parseDraftNumber(d.costPrice) : p.costPrice;
      const sale = d ? parseDraftNumber(d.salePrice) : p.salePrice;
      const metrics = calculateProductPricingMetrics(cost, sale);

      if (statusFilter === 'missing_cost' && cost > 0) return false;
      if (
        statusFilter === 'below_suggested' &&
        !(metrics.suggestedPrice > 0 && sale > 0 && sale < metrics.suggestedPrice - 0.01)
      ) {
        return false;
      }
      if (statusFilter === 'in_catalog' && !p.inCatalog) return false;

      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          cat.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, drafts, search, categoryFilter, statusFilter]);

  const summary = useMemo(() => {
    let pricedCount = 0;
    let missingCostCount = 0;
    let belowSuggestedCount = 0;
    let marginSum = 0;
    let netProfitSum = 0;

    for (const p of products) {
      const d = drafts[p.id];
      const cost = d ? parseDraftNumber(d.costPrice) : p.costPrice;
      const sale = d ? parseDraftNumber(d.salePrice) : p.salePrice;
      const metrics = calculateProductPricingMetrics(cost, sale);
      if (cost <= 0) {
        missingCostCount += 1;
      } else {
        pricedCount += 1;
        if (sale > 0) {
          marginSum += metrics.grossMarginPercent;
          netProfitSum += metrics.netProfit;
          if (sale < metrics.suggestedPrice - 0.01) {
            belowSuggestedCount += 1;
          }
        }
      }
    }

    const withCostAndSale = products.filter((p) => {
      const d = drafts[p.id];
      const cost = d ? parseDraftNumber(d.costPrice) : p.costPrice;
      const sale = d ? parseDraftNumber(d.salePrice) : p.salePrice;
      return cost > 0 && sale > 0;
    }).length;

    return {
      total: products.length,
      pricedCount,
      missingCostCount,
      belowSuggestedCount,
      avgGrossMargin: withCostAndSale > 0 ? marginSum / withCostAndSale : 0,
      avgNetProfit: withCostAndSale > 0 ? netProfitSum / withCostAndSale : 0,
    };
  }, [products, drafts]);

  const updateDraftField = (id: number, field: keyof RowDraft, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        costPrice: prev[id]?.costPrice ?? '',
        salePrice: prev[id]?.salePrice ?? '',
        [field]: value,
      },
    }));
  };

  const handleApplySuggested = (p: ProductRecord) => {
    const d = drafts[p.id];
    const cost = d ? parseDraftNumber(d.costPrice) : p.costPrice;
    const metrics = calculateProductPricingMetrics(cost, 0);
    if (metrics.suggestedPrice <= 0) return;
    updateDraftField(p.id, 'salePrice', metrics.suggestedPrice.toFixed(2));
  };

  const handleSaveRow = async (p: ProductRecord) => {
    const d = drafts[p.id];
    if (!d) return;
    const costVal = Number(parseDraftNumber(d.costPrice).toFixed(2));
    const saleVal = Number(parseDraftNumber(d.salePrice).toFixed(2));
    const suggestedVal = calculateProductPricingMetrics(costVal, saleVal).suggestedPrice;

    setSavingId(p.id);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<{
        product: ProductRecord;
        vitrineSynced?: boolean;
        vitrineError?: string;
      }>(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          costPrice: costVal,
          suggestedPrice: suggestedVal,
          salePrice: saleVal,
        }),
      });
      setProducts((prev) => prev.map((item) => (item.id === p.id ? res.product : item)));
      setDrafts((prev) => ({
        ...prev,
        [p.id]: {
          costPrice: toInputValue(res.product.costPrice),
          salePrice: toInputValue(res.product.salePrice),
        },
      }));
      setSavedNoticeId(p.id);
      window.setTimeout(() => {
        setSavedNoticeId((prev) => (prev === p.id ? null : prev));
      }, 2000);
      if (p.inCatalog && res.vitrineError) {
        setError(res.vitrineError);
      } else {
        setMessage(
          p.inCatalog && res.vitrineSynced
            ? `Preço de "${res.product.name}" salvo e atualizado na vitrine pública.`
            : `Precificação de "${res.product.name}" atualizada.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Erro ao salvar preço de "${p.name}".`);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAllDirty = async () => {
    if (dirtyProducts.length === 0) return;
    setSavingAll(true);
    setError(null);
    setMessage(null);
    let savedCount = 0;
    try {
      for (const p of dirtyProducts) {
        const d = drafts[p.id];
        if (!d) continue;
        const costVal = Number(parseDraftNumber(d.costPrice).toFixed(2));
        const saleVal = Number(parseDraftNumber(d.salePrice).toFixed(2));
        const suggestedVal = calculateProductPricingMetrics(costVal, saleVal).suggestedPrice;

        const res = await apiFetch<{ product: ProductRecord }>(`/api/admin/products/${p.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            costPrice: costVal,
            suggestedPrice: suggestedVal,
            salePrice: saleVal,
          }),
        });
        setProducts((prev) => prev.map((item) => (item.id === p.id ? res.product : item)));
        setDrafts((prev) => ({
          ...prev,
          [p.id]: {
            costPrice: toInputValue(res.product.costPrice),
            salePrice: toInputValue(res.product.salePrice),
          },
        }));
        savedCount += 1;
      }
      setMessage(`${savedCount} produto(s) atualizado(s) com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar alterações em lote.');
    } finally {
      setSavingAll(false);
    }
  };

  const feePercentLabel = (PAYMENT_FEE_RATE * 100).toFixed(1).replace('.', ',');

  return (
    <div className="space-y-4 sm:space-y-6">
      <TopProgressBar active={loading || savingId !== null || savingAll} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-semibold text-zinc-950 tracking-tight">
            Precificação
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Defina custo, confira o preço sugerido, ajuste o preço final e acompanhe margem bruta e lucro líquido.
          </p>
        </div>

        {dirtyProducts.length > 0 && (
          <button
            type="button"
            disabled={savingAll}
            onClick={handleSaveAllDirty}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer disabled:opacity-60 shrink-0"
          >
            {savingAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>
              {savingAll
                ? 'Salvando alterações...'
                : `Salvar ${dirtyProducts.length} alteraç${dirtyProducts.length === 1 ? 'ão' : 'ões'}`}
            </span>
          </button>
        )}
      </div>

      {/* Formula Info Banner */}
      <FadeInItem delay={0.02}>
        <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="inline-flex items-start sm:items-center gap-2 font-medium text-zinc-900">
            <Calculator className="h-4 w-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Regra Sugerido:</strong> (Custo + {formatBRL(OPERATIONAL_COST_BRL)} op.) × 1,35 ÷ (1 - {feePercentLabel}% taxa)
            </span>
          </div>
          <span className="text-[11px] text-zinc-600 font-mono">
            Lucro Líq. = Final − {feePercentLabel}% taxa − Custo − {formatBRL(OPERATIONAL_COST_BRL)}
          </span>
        </div>
      </FadeInItem>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`text-left bg-white border rounded-xl p-3 sm:p-5 space-y-0.5 sm:space-y-1 cursor-pointer transition-colors ${
            statusFilter === 'all' ? 'border-zinc-950' : 'border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <p className="text-[11px] sm:text-xs text-zinc-500">Peças Precificadas</p>
          <p className="text-base sm:text-2xl font-semibold text-zinc-950 font-mono tabular-nums">
            {summary.pricedCount} / {summary.total}
          </p>
          <p className="text-[10px] sm:text-[11px] text-zinc-400">com custo informado</p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('missing_cost')}
          className={`text-left bg-white border rounded-xl p-3 sm:p-5 space-y-0.5 sm:space-y-1 cursor-pointer transition-colors ${
            statusFilter === 'missing_cost' ? 'border-amber-600' : 'border-zinc-200 hover:border-zinc-300'
          }`}
        >
          <p className="text-[11px] sm:text-xs text-zinc-500">Sem Custo Definido</p>
          <p className="text-base sm:text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {summary.missingCostCount}
          </p>
          <p className="text-[10px] sm:text-[11px] text-zinc-400">aguardando precificação</p>
        </button>

        <div className="bg-white border border-zinc-200 rounded-xl p-3 sm:p-5 space-y-0.5 sm:space-y-1">
          <p className="text-[11px] sm:text-xs text-zinc-500">Margem Bruta Média</p>
          <p className="text-base sm:text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {summary.avgGrossMargin.toFixed(1)}%
          </p>
          <p className="text-[10px] sm:text-[11px] text-zinc-400">sobre preço final</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-3 sm:p-5 space-y-0.5 sm:space-y-1">
          <p className="text-[11px] sm:text-xs text-zinc-500">Lucro Líquido Médio</p>
          <p className="text-base sm:text-2xl font-semibold text-zinc-950 font-mono tabular-nums">
            {formatBRL(summary.avgNetProfit)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-zinc-400">
            {summary.belowSuggestedCount} abaixo do sugerido
          </p>
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar produto ou código SKU..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg font-medium"
        >
          <option value="Todas">Todas as Categorias ({products.length})</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as PricingFilter)}
          className="px-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg font-medium"
        >
          <option value="all">Todos os status</option>
          <option value="missing_cost">Sem custo definido ({summary.missingCostCount})</option>
          <option value="below_suggested">Abaixo do sugerido ({summary.belowSuggestedCount})</option>
          <option value="in_catalog">Exibidos na vitrine</option>
        </select>
      </div>

      {/* Pricing List */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        {loading && products.length === 0 ? (
          <TableSkeleton rows={7} />
        ) : filteredProducts.length === 0 ? (
          <div className="py-12 px-4 text-center text-xs text-zinc-500">
            Nenhum produto encontrado com os filtros selecionados.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-zinc-100">
              {filteredProducts.map((p) => {
                const d = drafts[p.id] || {
                  costPrice: toInputValue(p.costPrice),
                  salePrice: toInputValue(p.salePrice),
                };
                const costVal = parseDraftNumber(d.costPrice);
                const saleVal = parseDraftNumber(d.salePrice);
                const metrics = calculateProductPricingMetrics(costVal, saleVal);
                const dirty = isRowDirty(p);
                const isSaving = savingId === p.id;
                const justSaved = savedNoticeId === p.id;

                return (
                  <div
                    key={`mob-price-${p.id}`}
                    className={`p-3.5 space-y-3 ${dirty ? 'bg-amber-50/40' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0">
                        <ProductImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-950 leading-snug">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                          {p.stockCategory || p.category} · {p.stockQty} un.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-zinc-600">
                          Preço Custo (R$)
                        </label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          value={d.costPrice}
                          onChange={(e) => updateDraftField(p.id, 'costPrice', e.target.value)}
                          placeholder="0,00"
                          className="w-full px-2.5 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-zinc-600">
                          Preço Final (R$)
                        </label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0"
                          value={d.salePrice}
                          onChange={(e) => updateDraftField(p.id, 'salePrice', e.target.value)}
                          placeholder="0,00"
                          className="w-full px-2.5 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80 text-center">
                      <div>
                        <p className="text-[10px] text-zinc-500">Sugerido</p>
                        <p className="text-xs font-mono font-semibold text-zinc-950">
                          {metrics.suggestedPrice > 0 ? formatBRL(metrics.suggestedPrice) : '—'}
                        </p>
                        {metrics.suggestedPrice > 0 && (
                          <button
                            type="button"
                            onClick={() => handleApplySuggested(p)}
                            className="text-[10px] font-semibold text-amber-700 hover:underline cursor-pointer"
                          >
                            Usar
                          </button>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500">Margem Bruta</p>
                        <p
                          className={`text-xs font-mono font-semibold ${
                            saleVal <= 0
                              ? 'text-zinc-400'
                              : metrics.grossMarginPercent >= 35
                                ? 'text-emerald-700'
                                : metrics.grossMarginPercent >= 0
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                          }`}
                        >
                          {saleVal > 0 ? `${metrics.grossMarginPercent.toFixed(1)}%` : '—'}
                        </p>
                        <p className="text-[10px] font-mono text-zinc-500">
                          {saleVal > 0 ? formatBRL(metrics.grossProfit) : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500">Lucro Líq.</p>
                        <p
                          className={`text-xs font-mono font-semibold ${
                            saleVal <= 0
                              ? 'text-zinc-400'
                              : metrics.netProfit > 0
                                ? 'text-emerald-700'
                                : 'text-red-700'
                          }`}
                        >
                          {saleVal > 0 ? formatBRL(metrics.netProfit) : '—'}
                        </p>
                        <p className="text-[10px] font-mono text-zinc-500">
                          {saleVal > 0 ? `${metrics.netMarginPercent.toFixed(1)}%` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving || (!dirty && !justSaved)}
                      onClick={() => handleSaveRow(p)}
                      className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                        dirty
                          ? 'bg-zinc-950 text-white hover:bg-zinc-800'
                          : justSaved
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-zinc-100 text-zinc-500'
                      }`}
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : justSaved ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isSaving ? 'Salvando...' : justSaved ? 'Salvo!' : dirty ? 'Salvar Preço' : 'Atualizado'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto wh-h-scroll">
              <table className="w-full text-left border-collapse min-w-[920px]">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-3 text-right">Preço Custo</th>
                    <th className="py-3 px-3 text-right">Sugerido</th>
                    <th className="py-3 px-3 text-right">Preço Final</th>
                    <th className="py-3 px-3 text-right">Margem Bruta</th>
                    <th className="py-3 px-3 text-right">Lucro Líquido</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {filteredProducts.map((p) => {
                    const d = drafts[p.id] || {
                      costPrice: toInputValue(p.costPrice),
                      salePrice: toInputValue(p.salePrice),
                    };
                    const costVal = parseDraftNumber(d.costPrice);
                    const saleVal = parseDraftNumber(d.salePrice);
                    const metrics = calculateProductPricingMetrics(costVal, saleVal);
                    const dirty = isRowDirty(p);
                    const isSaving = savingId === p.id;
                    const justSaved = savedNoticeId === p.id;

                    return (
                      <tr
                        key={p.id}
                        className={`hover:bg-zinc-50 transition-colors ${dirty ? 'bg-amber-50/40' : ''}`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[210px] max-w-[300px]">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0">
                              <ProductImage
                                src={p.imageUrl}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-950 line-clamp-2 leading-tight">
                                {p.name}
                              </p>
                              <p className="text-[10px] text-zinc-500 font-mono truncate">
                                {p.stockCategory || p.category} · {p.stockQty} un.
                                {p.inCatalog ? ' · Vitrine' : ' · Só estoque'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0"
                            value={d.costPrice}
                            onChange={(e) => updateDraftField(p.id, 'costPrice', e.target.value)}
                            placeholder="0,00"
                            className="w-24 px-2 py-1.5 text-right text-xs font-mono border border-zinc-200 rounded-lg bg-white"
                          />
                        </td>

                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex flex-col items-end">
                            <span className="text-xs font-mono font-semibold text-zinc-900 tabular-nums">
                              {metrics.suggestedPrice > 0 ? formatBRL(metrics.suggestedPrice) : '—'}
                            </span>
                            {metrics.suggestedPrice > 0 && (
                              <button
                                type="button"
                                onClick={() => handleApplySuggested(p)}
                                className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700 hover:underline cursor-pointer"
                              >
                                Aplicar
                                <ArrowRight className="h-2.5 w-2.5" />
                              </button>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            min="0"
                            value={d.salePrice}
                            onChange={(e) => updateDraftField(p.id, 'salePrice', e.target.value)}
                            placeholder="0,00"
                            className="w-24 px-2 py-1.5 text-right text-xs font-mono border border-zinc-200 rounded-lg bg-white"
                          />
                        </td>

                        <td className="py-3 px-3 text-right">
                          {saleVal > 0 ? (
                            <div className="leading-tight">
                              <span
                                className={`block text-xs font-mono font-semibold tabular-nums ${
                                  metrics.grossMarginPercent >= 35
                                    ? 'text-emerald-700'
                                    : metrics.grossMarginPercent >= 0
                                      ? 'text-amber-700'
                                      : 'text-red-700'
                                }`}
                              >
                                {metrics.grossMarginPercent.toFixed(1)}%
                              </span>
                              <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                                {formatBRL(metrics.grossProfit)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right">
                          {saleVal > 0 ? (
                            <div className="leading-tight">
                              <span
                                className={`block text-xs font-mono font-semibold tabular-nums ${
                                  metrics.netProfit > 0 ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                {formatBRL(metrics.netProfit)}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-500 tabular-nums">
                                {metrics.netMarginPercent.toFixed(1)}% · taxa {formatBRL(metrics.feeAmount)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            disabled={isSaving || (!dirty && !justSaved)}
                            onClick={() => handleSaveRow(p)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
                              dirty
                                ? 'bg-zinc-950 text-white hover:bg-zinc-800'
                                : justSaved
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-zinc-100 text-zinc-500'
                            }`}
                          >
                            {isSaving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : justSaved ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Save className="h-3.5 w-3.5" />
                            )}
                            <span>{isSaving ? 'Salvando' : justSaved ? 'Salvo' : 'Salvar'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
