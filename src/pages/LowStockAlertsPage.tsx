import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { StockStatusIndicator } from '../components/StatusIndicator';
import { TableSkeleton } from '../components/TableSkeleton';
import { useInventory } from '../context/InventoryContext';

type AlertFilter = 'all' | 'out' | 'low';

export function LowStockAlertsPage() {
  const { lowStockProducts, outOfStockProducts, categories, isLoading } = useInventory();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [alertFilter, setAlertFilter] = useState<AlertFilter>('all');

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lowStockProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (alertFilter === 'out' && p.currentStock > 0) return false;
      if (alertFilter === 'low' && p.currentStock <= 0) return false;
      if (q) {
        const match =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [lowStockProducts, searchQuery, selectedCategory, alertFilter]);

  const totalDeficit = useMemo(
    () =>
      lowStockProducts.reduce(
        (sum, p) => sum + Math.max(0, p.minStockLevel - p.currentStock),
        0,
      ),
    [lowStockProducts],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Low Stock Alerts
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Items at or below their minimum stock threshold requiring replenishment.
          </p>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Active Alerts</p>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-2">
            {isLoading ? '—' : lowStockProducts.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Products at or below threshold</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Out of Stock</p>
          <p className="text-2xl font-display font-bold text-red-700 tabular-nums mt-2">
            {isLoading ? '—' : outOfStockProducts.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Zero units remaining</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Units Needed to Reach Min</p>
          <p className="text-2xl font-display font-bold text-amber-700 tabular-nums mt-2">
            {isLoading ? '—' : totalDeficit.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">Combined minimum threshold deficit</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search alerted products..."
              aria-label="Search low stock alerts"
              className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter alerts by category"
            className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto">
          {(
            [
              { id: 'all', label: 'All Alerts' },
              { id: 'out', label: 'Out of Stock' },
              { id: 'low', label: 'Low Stock' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAlertFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                alertFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      {isLoading ? (
        <TableSkeleton rows={5} columns={6} />
      ) : filteredAlerts.length === 0 ? (
        <EmptyState
          icon={lowStockProducts.length === 0 ? CheckCircle2 : AlertTriangle}
          title={
            lowStockProducts.length === 0
              ? 'No low-stock alerts'
              : 'No alerts match your filters'
          }
          description={
            lowStockProducts.length === 0
              ? 'Every product in your inventory is currently above its minimum threshold.'
              : 'Try adjusting your search query or severity filter.'
          }
          action={
            lowStockProducts.length === 0 ? (
              <Link
                to="/products"
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                View All Products
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setAlertFilter('all');
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Reset Filters
              </button>
            )
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Current Stock</th>
                  <th className="py-3 px-4 text-right">Min Level</th>
                  <th className="py-3 px-4 text-right">Deficit</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAlerts.map((item) => {
                  const deficit = Math.max(0, item.minStockLevel - item.currentStock);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-xs font-mono text-slate-500">{item.sku}</p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {item.currentStock} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.minStockLevel} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-red-700 whitespace-nowrap">
                        {deficit > 0 ? `-${deficit}` : 'At threshold'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StockStatusIndicator
                          currentStock={item.currentStock}
                          minStockLevel={item.minStockLevel}
                        />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Link
                          to={`/stock-operations?productId=${encodeURIComponent(item.id)}&type=IN`}
                          className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                        >
                          Restock IN
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
