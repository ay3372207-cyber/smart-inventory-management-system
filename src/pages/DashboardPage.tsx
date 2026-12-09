import {
  AlertTriangle,
  ArrowRight,
  History,
  Layers,
  Package,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryStockChart, MovementFlowChart } from '../components/DashboardCharts';
import { EmptyState } from '../components/EmptyState';
import { MovementTypeIndicator, StockStatusIndicator } from '../components/StatusIndicator';
import { TableSkeleton } from '../components/TableSkeleton';
import { useInventory } from '../context/InventoryContext';

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DashboardPage() {
  const {
    products,
    movements,
    lowStockProducts,
    outOfStockProducts,
    totalStockUnits,
    isLoading,
  } = useInventory();

  const recentMovements = movements.slice(0, 6);
  const recentInCount = movements
    .slice(0, 10)
    .filter((m) => m.movementType === 'IN')
    .reduce((sum, m) => sum + m.quantity, 0);
  const recentOutCount = movements
    .slice(0, 10)
    .filter((m) => m.movementType === 'OUT')
    .reduce((sum, m) => sum + m.quantity, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Inventory Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor stock capacity, threshold alerts, and recent inventory ledger activity.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/products"
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Browse Catalog
          </Link>
          <Link
            to="/low-stock"
            className="px-3.5 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Review Alerts
          </Link>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <section aria-label="Key Inventory Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Total Products</span>
            <Package className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
            {isLoading ? '—' : products.length.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">Active catalog SKUs</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Total Stock</span>
            <Layers className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
            {isLoading ? '—' : totalStockUnits.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">Units currently on hand</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Low-Stock Count</span>
            <AlertTriangle
              className={`w-4 h-4 ${lowStockProducts.length > 0 ? 'text-amber-600' : 'text-slate-400'}`}
              aria-hidden="true"
            />
          </div>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
            {isLoading ? '—' : lowStockProducts.length.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {outOfStockProducts.length > 0
              ? `${outOfStockProducts.length} out of stock`
              : 'At or below reorder threshold'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Recent Movements</span>
            <History className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="text-2xl font-display font-bold text-slate-900 tabular-nums">
            {isLoading ? '—' : movements.length.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
            +{recentInCount} IN · -{recentOutCount} OUT (last 10)
          </p>
        </div>
      </section>

      {/* Analytics Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col [&>div]:flex-1">
          <MovementFlowChart movements={movements} />
        </div>
        <div className="lg:col-span-5 flex flex-col [&>div]:flex-1">
          <CategoryStockChart products={products} />
        </div>
      </section>

      {/* Recent Movements & Attention Needed */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Movements Table */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Stock Movements</h2>
              <p className="text-xs text-slate-500 mt-0.5">Latest recorded Stock IN and Stock OUT transactions</p>
            </div>
            <Link
              to="/movements"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={5} columns={4} />
            </div>
          ) : recentMovements.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={History}
                title="No movements recorded yet"
                description="Stock IN receipts and Stock OUT dispatches will appear here once recorded."
                action={
                  <Link
                    to="/stock-operations"
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    Record First Movement
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-5">Product</th>
                    <th className="py-2.5 px-4">Operation</th>
                    <th className="py-2.5 px-4 text-right">Quantity</th>
                    <th className="py-2.5 px-5 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentMovements.map((mov) => (
                    <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5">
                        <p className="font-medium text-slate-900 truncate max-w-[240px]">
                          {mov.productName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono truncate max-w-[240px]">
                          {mov.productSku}
                          {mov.note ? ` · ${mov.note}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <MovementTypeIndicator type={mov.movementType} />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        <span
                          className={
                            mov.movementType === 'IN' ? 'text-emerald-700' : 'text-amber-700'
                          }
                        >
                          {mov.movementType === 'IN' ? '+' : '-'}
                          {mov.quantity}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formatRelativeTime(mov.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Watchlist */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Attention Required</h2>
              <p className="text-xs text-slate-500 mt-0.5">Items at or below reorder threshold</p>
            </div>
            <Link
              to="/low-stock"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <span>All alerts</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="p-4 flex-1">
            {isLoading ? (
              <TableSkeleton rows={4} columns={2} />
            ) : lowStockProducts.length === 0 ? (
              <EmptyState
                icon={AlertTriangle}
                title="All stock levels healthy"
                description="No products are currently at or below their minimum stock threshold."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {lowStockProducts.slice(0, 5).map((item) => (
                  <li key={item.id} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StockStatusIndicator
                          currentStock={item.currentStock}
                          minStockLevel={item.minStockLevel}
                        />
                        <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {item.currentStock}/{item.minStockLevel} {item.unit}
                        </span>
                      </div>
                    </div>
                    <Link
                      to={`/stock-operations?productId=${encodeURIComponent(item.id)}&type=IN`}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      Restock
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
