import { Lock, Package, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AddProductModal } from '../components/AddProductModal';
import { EmptyState } from '../components/EmptyState';
import { StockStatusIndicator } from '../components/StatusIndicator';
import { TableSkeleton } from '../components/TableSkeleton';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';

type StatusFilter = 'all' | 'healthy' | 'low' | 'out';
type SortOption = 'name_asc' | 'stock_asc' | 'stock_desc';

export function ProductsPage() {
  const { user } = useAuth();
  const { products, categories, isLoading } = useInventory();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('name_asc');
  const [modalOpen, setModalOpen] = useState(false);

  const isOwner = user?.role === 'owner';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;

      if (statusFilter === 'out' && p.currentStock > 0) return false;
      if (statusFilter === 'low' && (p.currentStock <= 0 || p.currentStock > p.minStockLevel)) {
        return false;
      }
      if (statusFilter === 'healthy' && p.currentStock <= p.minStockLevel) return false;

      if (q) {
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description?.toLowerCase().includes(q) ?? false);
        if (!matches) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'stock_asc') return a.currentStock - b.currentStock;
      if (sortBy === 'stock_desc') return b.currentStock - a.currentStock;
      return a.name.localeCompare(b.name);
    });
  }, [products, searchQuery, selectedCategory, statusFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'all' || statusFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Product Catalog
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse inventory SKUs, stock thresholds, and initiate stock adjustments.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isOwner ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Product</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Catalog additions require Owner role</span>
            </div>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name, SKU, or description..."
              aria-label="Search products"
              className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="name_asc">Sort: Name (A–Z)</option>
              <option value="stock_asc">Sort: Stock (Lowest first)</option>
              <option value="stock_desc">Sort: Stock (Highest first)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            {(
              [
                { id: 'all', label: 'All Items' },
                { id: 'healthy', label: 'Healthy' },
                { id: 'low', label: 'Low Stock' },
                { id: 'out', label: 'Out of Stock' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
            <span>
              Showing {filteredProducts.length} of {products.length} products
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="font-sans font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Product Listing */}
      {isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title={hasActiveFilters ? 'No matching products' : 'No products in catalog'}
          description={
            hasActiveFilters
              ? 'No items matched your current search or category filters.'
              : 'Add your first inventory item to begin tracking stock levels and movements.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Clear All Filters
              </button>
            ) : isOwner ? (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Add First Product
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">SKU</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Current Stock</th>
                    <th className="py-3 px-4 text-right">Min Level</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {p.sku}
                      </td>
                      <td className="py-3 px-4 max-w-[280px]">
                        <p className="font-medium text-slate-900 truncate">{p.name}</p>
                        {p.description ? (
                          <p className="text-xs text-slate-500 truncate mt-0.5">{p.description}</p>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{p.category}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {p.currentStock.toLocaleString()}{' '}
                        <span className="text-xs font-normal text-slate-500">{p.unit}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {p.minStockLevel.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <StockStatusIndicator
                          currentStock={p.currentStock}
                          minStockLevel={p.minStockLevel}
                        />
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/stock-operations?productId=${encodeURIComponent(p.id)}&type=IN`}
                            className="px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                          >
                            IN
                          </Link>
                          <Link
                            to={`/stock-operations?productId=${encodeURIComponent(p.id)}&type=OUT`}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                          >
                            OUT
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="md:hidden space-y-3">
            {filteredProducts.map((p) => (
              <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-500">
                      {p.sku} · {p.category}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{p.name}</h3>
                  </div>
                  <StockStatusIndicator
                    currentStock={p.currentStock}
                    minStockLevel={p.minStockLevel}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div className="font-mono tabular-nums text-slate-700">
                    Stock: <span className="font-semibold text-slate-900">{p.currentStock}</span> /
                    Min: {p.minStockLevel} {p.unit}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/stock-operations?productId=${encodeURIComponent(p.id)}&type=IN`}
                      className="px-2.5 py-1 font-medium text-emerald-800 bg-emerald-50 rounded-md"
                    >
                      IN
                    </Link>
                    <Link
                      to={`/stock-operations?productId=${encodeURIComponent(p.id)}&type=OUT`}
                      className="px-2.5 py-1 font-medium text-slate-700 bg-slate-100 rounded-md"
                    >
                      OUT
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <AddProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        existingCategories={categories}
      />
    </div>
  );
}
