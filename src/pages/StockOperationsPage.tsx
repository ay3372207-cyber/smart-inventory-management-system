import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { MovementTypeIndicator, StockStatusIndicator } from '../components/StatusIndicator';
import { useInventory } from '../context/InventoryContext';
import type { MovementType } from '../types/inventory';

export function StockOperationsPage() {
  const { products, movements, isLoading, recordMovement } = useInventory();
  const [searchParams] = useSearchParams();

  const initialProductId = searchParams.get('productId') ?? '';
  const initialTypeParam = searchParams.get('type')?.toUpperCase();
  const initialType: MovementType = initialTypeParam === 'OUT' ? 'OUT' : 'IN';

  const [movementType, setMovementType] = useState<MovementType>(initialType);
  const [selectedProductId, setSelectedProductId] = useState<string>(initialProductId);
  const [quantity, setQuantity] = useState<string>('1');
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialProductId) setSelectedProductId(initialProductId);
  }, [initialProductId]);

  useEffect(() => {
    if (initialTypeParam === 'IN' || initialTypeParam === 'OUT') {
      setMovementType(initialTypeParam);
    }
  }, [initialTypeParam]);

  useEffect(() => {
    if (!selectedProductId && products.length > 0) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const parsedQty = Number(quantity);
  const isValidQty = Number.isInteger(parsedQty) && parsedQty > 0;

  const exceedsAvailable =
    movementType === 'OUT' &&
    selectedProduct !== null &&
    isValidQty &&
    parsedQty > selectedProduct.currentStock;

  const isOutOfStockForOut =
    movementType === 'OUT' && selectedProduct !== null && selectedProduct.currentStock <= 0;

  const projectedStock = useMemo(() => {
    if (!selectedProduct) return null;
    if (!isValidQty) return selectedProduct.currentStock;
    return movementType === 'IN'
      ? selectedProduct.currentStock + parsedQty
      : selectedProduct.currentStock - parsedQty;
  }, [selectedProduct, isValidQty, movementType, parsedQty]);

  const canSubmit =
    Boolean(selectedProduct) &&
    isValidQty &&
    !exceedsAvailable &&
    !isOutOfStockForOut &&
    !submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!selectedProduct) {
      setError('Please select a product first.');
      return;
    }

    if (!isValidQty) {
      setError('Quantity must be a positive whole number.');
      return;
    }

    if (movementType === 'OUT' && parsedQty > selectedProduct.currentStock) {
      setError(
        `Cannot dispatch ${parsedQty} ${selectedProduct.unit}. Only ${selectedProduct.currentStock} ${selectedProduct.unit} currently available.`,
      );
      return;
    }

    setSubmitting(true);
    const res = await recordMovement({
      productId: selectedProduct.id,
      movementType,
      quantity: parsedQty,
      note: note.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to record stock movement.');
      return;
    }

    const updatedText =
      res.resultingStock !== null && res.resultingStock !== undefined
        ? ` Updated stock: ${res.resultingStock} ${selectedProduct.unit}.`
        : '';
    setSuccessMsg(
      `Recorded Stock ${movementType} of ${parsedQty} ${selectedProduct.unit} for ${selectedProduct.name}.${updatedText}`,
    );
    setQuantity('1');
    setNote('');
  };

  const recentOperations = movements.slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
          Stock Operations
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Execute Stock IN receipts and Stock OUT dispatches via the approved database movement
          ledger.
        </p>
      </div>

      {!isLoading && products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products available for stock operations"
          description="Products must exist in the catalog before Stock IN or Stock OUT movements can be recorded."
          action={
            <Link
              to="/products"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Go to Products
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Operation Form */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Record Stock Movement</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stock levels update atomically through <span className="font-mono">record_stock_movement</span>.
              </p>
            </div>

            {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

            {successMsg ? (
              <div
                role="status"
                className="flex items-start gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-semibold">Movement Recorded</p>
                  <p className="mt-0.5 text-emerald-800">{successMsg}</p>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Operation Type Selector */}
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Operation Type
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMovementType('IN');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors ${
                      movementType === 'IN'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Stock IN (Receive)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMovementType('OUT');
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors ${
                      movementType === 'OUT'
                        ? 'bg-amber-50 border-amber-600 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    <span>Stock OUT (Dispatch)</span>
                  </button>
                </div>
              </div>

              {/* Product Selector */}
              <div>
                <label htmlFor="op-product" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Select Product
                </label>
                <select
                  id="op-product"
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) — Available: {p.currentStock} {p.unit}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label htmlFor="op-qty" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Quantity {selectedProduct ? `(${selectedProduct.unit})` : ''}
                </label>
                <input
                  id="op-qty"
                  type="number"
                  min={1}
                  max={
                    movementType === 'OUT' && selectedProduct
                      ? Math.max(selectedProduct.currentStock, 1)
                      : undefined
                  }
                  step={1}
                  required
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              {/* Negative Stock Guard Warning */}
              {isOutOfStockForOut ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-900"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <span className="font-semibold">{selectedProduct?.name}</span> has 0{' '}
                    {selectedProduct?.unit} on hand. Stock OUT is blocked to prevent negative
                    inventory. Switch to Stock IN to replenish.
                  </span>
                </div>
              ) : exceedsAvailable ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-900"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Negative stock prevented: requested dispatch of{' '}
                    <span className="font-mono font-semibold">{parsedQty}</span> exceeds current
                    available stock of{' '}
                    <span className="font-mono font-semibold">
                      {selectedProduct?.currentStock}
                    </span>{' '}
                    {selectedProduct?.unit}.
                  </span>
                </div>
              ) : null}

              {/* Note */}
              <div>
                <label htmlFor="op-note" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Note / Reference
                </label>
                <input
                  id="op-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    movementType === 'IN'
                      ? 'e.g. PO-2026-425 Stationery vendor delivery'
                      : 'e.g. Issued to Computer Science Department'
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              {/* Impact Preview */}
              {selectedProduct ? (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Current Stock</p>
                    <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {selectedProduct.currentStock} {selectedProduct.unit}
                    </p>
                  </div>
                  <div className="text-slate-400" aria-hidden="true">
                    →
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Projected After Operation</p>
                    <p
                      className={`font-mono tabular-nums font-semibold mt-0.5 ${
                        projectedStock !== null && projectedStock < 0
                          ? 'text-red-700'
                          : projectedStock !== null &&
                              projectedStock <= selectedProduct.minStockLevel
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {projectedStock} {selectedProduct.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Threshold</p>
                    <p className="font-mono tabular-nums text-slate-700 mt-0.5">
                      {selectedProduct.minStockLevel} {selectedProduct.unit}
                    </p>
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting
                  ? 'Recording Movement...'
                  : movementType === 'IN'
                    ? 'Confirm Stock IN'
                    : 'Confirm Stock OUT'}
              </button>
            </form>
          </div>

          {/* Right Summary & Live Recent Feed */}
          <div className="lg:col-span-5 space-y-6">
            {selectedProduct ? (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-slate-500">
                      {selectedProduct.sku} · {selectedProduct.category}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                      {selectedProduct.name}
                    </h3>
                  </div>
                  <StockStatusIndicator
                    currentStock={selectedProduct.currentStock}
                    minStockLevel={selectedProduct.minStockLevel}
                  />
                </div>
                {selectedProduct.description ? (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedProduct.description}
                  </p>
                ) : null}
                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">On Hand</span>
                    <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                      {selectedProduct.currentStock} {selectedProduct.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Min Level</span>
                    <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                      {selectedProduct.minStockLevel} {selectedProduct.unit}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Recent Operations</h3>
                <Link
                  to="/movements"
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Full audit log
                </Link>
              </div>
              {recentOperations.length === 0 ? (
                <div className="p-5 text-xs text-slate-500">No operations recorded yet.</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentOperations.map((mov) => (
                    <li key={mov.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {mov.productName}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <MovementTypeIndicator type={mov.movementType} />
                          {mov.note ? (
                            <span className="text-xs text-slate-500 truncate">
                              · {mov.note}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <span
                        className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                          mov.movementType === 'IN' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {mov.movementType === 'IN' ? '+' : '-'}
                        {mov.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
