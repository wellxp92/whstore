export interface VitrineSyncProductInput {
  sku: string;
  name: string;
  description?: string | null;
  category: string;
  imageUrl?: string | null;
  extraImages?: string[];
  videoUrl?: string | null;
  installmentsText?: string | null;
  salePrice: number;
  stockQty: number;
  inCatalog: boolean;
  active: boolean;
}

export function normalizeVitrineNameKey(name: string | null | undefined): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function slugifyVitrineCategory(name: string | null | undefined): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatVitrineInstallments(price: number): string {
  if (!Number.isFinite(price) || price < 60) return '';
  const times = price >= 250 ? 6 : 3;
  const val = (price / times).toFixed(2).replace('.', ',');
  return `ou até ${times}x de R$ ${val} sem juros`;
}

export function collectVitrineImageUrls(
  imageUrl?: string | null,
  extraImages?: string[]
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [imageUrl, ...(Array.isArray(extraImages) ? extraImages : [])]) {
    const clean = String(raw || '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export function buildSupabaseVitrineProductPayload(
  targetId: string,
  categoryId: string | null,
  input: VitrineSyncProductInput
) {
  const salePrice = Math.max(0, Number(Number(input.salePrice || 0).toFixed(2)));
  const cleanCategory = String(input.category || '').trim() || 'Joias';
  const cleanInstallments = String(input.installmentsText || '').trim();
  const installments = cleanInstallments || formatVitrineInstallments(salePrice) || null;
  const cleanDescription = String(input.description || '').trim() || null;
  const cleanVideo = String(input.videoUrl || '').trim() || null;
  const inStock = Boolean(input.active) && Number(input.stockQty || 0) > 0;

  return {
    id: targetId.trim(),
    name: String(input.name || '').trim(),
    category_id: categoryId,
    category_name: cleanCategory,
    price: salePrice,
    installments,
    description: cleanDescription,
    in_stock: inStock,
    video_url: cleanVideo,
    updated_at: new Date().toISOString(),
  };
}
