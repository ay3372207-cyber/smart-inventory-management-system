import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import { ErrorBanner } from './ErrorBanner';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingCategories: string[];
}

export function AddProductModal({
  isOpen,
  onClose,
  existingCategories,
}: AddProductModalProps) {
  const { isDemoMode } = useAuth();
  const { createProduct } = useInventory();
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState(existingCategories[0] ?? 'Paper & Books');
  const [unit, setUnit] = useState('units');
  const [unitPrice, setUnitPrice] = useState('');
  const [initialStock, setInitialStock] = useState('0');
  const [minStockLevel, setMinStockLevel] = useState('5');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setSku('');
    setCategory(existingCategories[0] ?? 'Paper & Books');
    setUnit('units');
    setUnitPrice('');
    setInitialStock('0');
    setMinStockLevel('5');
    setDescription('');
    setError(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !sku.trim() || !category.trim()) {
      setError('Product name, SKU, and category are required.');
      return;
    }

    const parsedInitial = Number(initialStock);
    const parsedMin = Number(minStockLevel);
    const parsedPrice = unitPrice.trim() ? Number(unitPrice) : undefined;

    if (!Number.isInteger(parsedInitial) || parsedInitial < 0) {
      setError('Initial stock must be a whole number of 0 or greater.');
      return;
    }

    if (!Number.isInteger(parsedMin) || parsedMin < 0) {
      setError('Minimum stock threshold must be a whole number of 0 or greater.');
      return;
    }

    if (parsedPrice !== undefined && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      setError('Unit price must be zero or positive.');
      return;
    }

    setSubmitting(true);
    const res = await createProduct({
      name: name.trim(),
      sku: sku.trim(),
      category: category.trim(),
      unit: unit.trim() || 'units',
      initialStock: parsedInitial,
      minStockLevel: parsedMin,
      ...(isDemoMode
        ? {
            unitPrice: parsedPrice,
            description: description.trim(),
          }
        : {}),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Failed to create product.');
      return;
    }

    resetForm();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-product-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="add-product-title" className="text-lg font-semibold text-slate-900">
              Add New Product
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Creates catalog entry with initial stock via approved database function.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prod-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                Product Name
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Spiral Drawing Pad"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-sku" className="block text-sm font-medium text-slate-700 mb-1.5">
                SKU Code
              </label>
              <input
                id="prod-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. STN-DP-A3"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-category" className="block text-sm font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <input
                id="prod-category"
                type="text"
                required
                list="category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Paper & Books"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <datalist id="category-suggestions">
                {existingCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="prod-initial" className="block text-sm font-medium text-slate-700 mb-1.5">
                Initial Stock
              </label>
              <input
                id="prod-initial"
                type="number"
                min={0}
                step={1}
                required
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-min" className="block text-sm font-medium text-slate-700 mb-1.5">
                Low-Stock Threshold
              </label>
              <input
                id="prod-min"
                type="number"
                min={0}
                step={1}
                required
                value={minStockLevel}
                onChange={(e) => setMinStockLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="prod-unit" className="block text-sm font-medium text-slate-700 mb-1.5">
                Unit Label
              </label>
              <input
                id="prod-unit"
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="units, boxes, packs"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            {isDemoMode ? (
              <>
                <div>
                  <label htmlFor="prod-price" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Unit Price (Demo Only)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="prod-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Description (Demo Only)
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Specifications, storage aisle, or usage notes"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              </>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {submitting ? 'Creating Product...' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
