import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Package, Search, X } from 'lucide-react';
import type { ProductRecord } from '../../types/wh.ts';
import { formatBRL } from '../../utils/format.ts';

interface ProductSearchSelectProps {
  products: ProductRecord[];
  selectedProductId: number;
  onSelect: (productId: number) => void;
  fallbackProduct?: {
    productId: number;
    productName: string;
    unitPrice?: number;
    imageUrl?: string;
  };
  disabled?: boolean;
}

function normalizeSearchText(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function ProductThumb({
  src,
  alt,
  sizeClass = 'w-12 h-12',
}: {
  src?: string | null;
  alt: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || !src.trim() || failed) {
    return (
      <div
        className={`${sizeClass} rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0 text-zinc-400`}
        aria-hidden="true"
      >
        <Package className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-lg object-cover bg-zinc-100 border border-zinc-200 shrink-0`}
    />
  );
}

export const ProductSearchSelect: React.FC<ProductSearchSelectProps> = ({
  products,
  selectedProductId,
  onSelect,
  fallbackProduct,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [isDarkHost, setIsDarkHost] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category && p.category.trim()) set.add(p.category.trim());
    }
    return ['Todas', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))];
  }, [products]);

  useEffect(() => {
    if (!open) return;
    setIsDarkHost(Boolean(containerRef.current?.closest('.wh-admin-dark')));

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setCategoryFilter('Todas');
    }
  }, [open]);

  const filteredProducts = useMemo(() => {
    const byCategory =
      categoryFilter === 'Todas'
        ? products
        : products.filter((p) => p.category === categoryFilter);

    const cleanQuery = normalizeSearchText(query);
    if (!cleanQuery) return byCategory;

    const terms = cleanQuery.split(/\s+/).filter(Boolean);
    return byCategory.filter((p) => {
      const haystack = normalizeSearchText(
        `${p.name} ${p.sku || ''} ${p.category || ''} ${p.stockCategory || ''} ${p.warrantyCode || ''}`
      );
      return terms.every((t) => haystack.includes(t));
    });
  }, [products, query, categoryFilter]);

  const triggerName =
    selectedProduct?.name || fallbackProduct?.productName || 'Selecionar produto...';
  const triggerPrice = selectedProduct
    ? selectedProduct.salePrice
    : fallbackProduct?.unitPrice ?? 0;
  const triggerImage = selectedProduct?.imageUrl || fallbackProduct?.imageUrl || '';

  return (
    <div ref={containerRef} className="w-full min-w-0">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left border border-zinc-200 rounded-xl bg-white hover:border-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors cursor-pointer disabled:opacity-50"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <ProductThumb src={triggerImage} alt={triggerName} sizeClass="w-12 h-12" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs sm:text-sm font-semibold text-zinc-950 whitespace-normal break-words leading-snug">
              {triggerName}
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono tabular-nums text-zinc-500">
              <span className="font-semibold text-zinc-800">
                {triggerPrice > 0 ? formatBRL(triggerPrice) : 'Valor a definir'}
              </span>
              {selectedProduct && (
                <span>
                  Estoque: <strong>{selectedProduct.stockQty}</strong>
                </span>
              )}
              {selectedProduct?.category && (
                <span className="font-sans text-zinc-400">{selectedProduct.category}</span>
              )}
              {selectedProduct?.sku && <span className="text-zinc-400">#{selectedProduct.sku}</span>}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-100 text-[11px] font-semibold text-zinc-700 shrink-0">
          <span className="hidden sm:inline">Trocar</span>
          <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
        </span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 ${
              isDarkHost ? 'wh-admin-dark dark' : ''
            }`}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-zinc-200 bg-white shadow-2xl overflow-hidden"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* Picker Header */}
              <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-zinc-200 flex items-center justify-between gap-3 bg-white">
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-zinc-950">
                    Pesquisar e Selecionar Produto
                  </h3>
                  <p className="text-[11px] sm:text-xs text-zinc-500">
                    Mostrando {filteredProducts.length} de {products.length} produtos disponíveis
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar busca de produtos"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Search & Category Filter */}
              <div className="p-3 sm:p-4 border-b border-zinc-200 bg-zinc-50 flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Digite o nome completo da peça, categoria ou código..."
                    className="w-full pl-10 pr-9 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white focus:outline-none focus:border-zinc-950"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Limpar busca"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {categories.length > 2 && (
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2.5 text-xs sm:text-sm border border-zinc-200 rounded-xl bg-white font-medium text-zinc-800 sm:w-48"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === 'Todas' ? 'Todas categorias' : cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Product List (Full Names Visible) */}
              <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 bg-white">
                {filteredProducts.length === 0 ? (
                  <div className="px-6 py-12 text-center space-y-1.5">
                    <p className="text-sm font-medium text-zinc-900">
                      Nenhum produto encontrado para &ldquo;{query}&rdquo;
                    </p>
                    <p className="text-xs text-zinc-500">
                      Tente buscar por outra palavra ou selecione &ldquo;Todas categorias&rdquo;.
                    </p>
                  </div>
                ) : (
                  filteredProducts.map((p) => {
                    const isSelected = p.id === selectedProductId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelect(p.id);
                          setOpen(false);
                        }}
                        className={`w-full px-4 py-3 sm:px-5 sm:py-3.5 flex items-start sm:items-center justify-between gap-3.5 text-left transition-colors cursor-pointer ${
                          isSelected ? 'bg-amber-50/70' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          <ProductThumb
                            src={p.imageUrl}
                            alt={p.name}
                            sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-xs sm:text-sm font-semibold text-zinc-950 whitespace-normal break-words leading-snug">
                              {p.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-500">
                              <span>{p.category}</span>
                              {p.sku && <span className="font-mono">SKU: {p.sku}</span>}
                              <span
                                className={`font-mono font-medium ${
                                  p.stockQty > 0 ? 'text-emerald-700' : 'text-red-600'
                                }`}
                              >
                                {p.stockQty > 0 ? `Disponível: ${p.stockQty} un.` : 'Sem estoque'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 pt-0.5 sm:pt-0 text-right">
                          <div>
                            <p className="text-xs sm:text-sm font-mono tabular-nums font-bold text-zinc-950">
                              {p.salePrice > 0 ? formatBRL(p.salePrice) : 'A definir'}
                            </p>
                            {isSelected && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                                <Check className="h-3 w-3" />
                                Selecionado
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
