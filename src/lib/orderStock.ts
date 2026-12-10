export interface OrderStockResolutionInput {
  previousStatus: string;
  nextStatus: string;
  previousStockDeducted: boolean;
  nextPaymentStatus: string;
  payDelta: number;
  currentProductStockQty: number;
  requestedQty: number;
}

export interface OrderStockResolution {
  shouldRunDeduction: boolean;
  insufficientStockError: boolean;
  deductQty: number;
  newStockQty: number;
}

export function resolveOrderItemStockDeduction(
  input: OrderStockResolutionInput
): OrderStockResolution {
  const safeStock = Math.max(0, Math.floor(Number(input.currentProductStockQty || 0)));
  const qty = Math.max(1, Math.floor(Number(input.requestedQty || 1)));

  if (
    input.previousStockDeducted ||
    input.nextStatus === 'cancelado' ||
    input.nextStatus === 'aguardando_confirmacao'
  ) {
    return {
      shouldRunDeduction: false,
      insufficientStockError: false,
      deductQty: 0,
      newStockQty: safeStock,
    };
  }

  // Only block with INSUFFICIENT_STOCK when confirming an unpaid catalog reservation
  // without payment. Already-confirmed (fiado) orders or orders receiving payment must
  // never fail even if stock was already manually removed/zeroed.
  const isUnpaidCatalogConfirmation =
    input.previousStatus === 'aguardando_confirmacao' &&
    input.payDelta <= 0 &&
    input.nextPaymentStatus !== 'pago';

  if (isUnpaidCatalogConfirmation && safeStock < qty) {
    return {
      shouldRunDeduction: false,
      insufficientStockError: true,
      deductQty: 0,
      newStockQty: safeStock,
    };
  }

  const deductQty = Math.min(safeStock, qty);
  return {
    shouldRunDeduction: true,
    insufficientStockError: false,
    deductQty,
    newStockQty: safeStock - deductQty,
  };
}

export interface OrderItemQuantityInput {
  productId: number;
  quantity: number;
}

export interface OrderItemStockDelta {
  productId: number;
  oldQty: number;
  newQty: number;
  /** Positive means additional units need to be deducted from stock; negative means units should be restored. */
  delta: number;
}

export function computeOrderItemStockDeltas(
  oldItems: OrderItemQuantityInput[],
  newItems: OrderItemQuantityInput[]
): OrderItemStockDelta[] {
  const oldByProduct = new Map<number, number>();
  for (const item of oldItems) {
    const pid = Number(item.productId);
    const qty = Math.max(0, Math.floor(Number(item.quantity || 0)));
    if (!Number.isFinite(pid) || pid <= 0 || qty <= 0) continue;
    oldByProduct.set(pid, (oldByProduct.get(pid) || 0) + qty);
  }

  const newByProduct = new Map<number, number>();
  for (const item of newItems) {
    const pid = Number(item.productId);
    const qty = Math.max(0, Math.floor(Number(item.quantity || 0)));
    if (!Number.isFinite(pid) || pid <= 0 || qty <= 0) continue;
    newByProduct.set(pid, (newByProduct.get(pid) || 0) + qty);
  }

  const allProductIds = new Set<number>([...oldByProduct.keys(), ...newByProduct.keys()]);
  const deltas: OrderItemStockDelta[] = [];

  for (const productId of allProductIds) {
    const oldQty = oldByProduct.get(productId) || 0;
    const newQty = newByProduct.get(productId) || 0;
    const delta = newQty - oldQty;
    if (delta !== 0) {
      deltas.push({ productId, oldQty, newQty, delta });
    }
  }

  return deltas;
}

