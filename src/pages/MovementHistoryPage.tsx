import { Download, History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { MovementTypeIndicator } from '../components/StatusIndicator';
import { TableSkeleton } from '../components/TableSkeleton';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import type { MovementType } from '../types/inventory';

type TypeFilter = 'ALL' | MovementType;
type DateRangeFilter = 'all' | 'today' | '7d' | '30d';

function formatAuditDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MovementHistoryPage() {
  const { isDemoMode } = useAuth();
  const { movements, products, isLoading } = useInventory();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [productFilter, setProductFilter] = useState('all');

  const filteredMovements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();

    return movements.filter((m) => {
      if (typeFilter !== 'ALL' && m.movementType !== typeFilter) return false;
      if (productFilter !== 'all' && m.productId !== productFilter) return false;

      if (dateRange !== 'all') {
        const ts = new Date(m.createdAt).getTime();
        if (!Number.isNaN(ts)) {
          if (dateRange === 'today') {
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            if (ts < todayStart.getTime()) return false;
          } else if (dateRange === '7d' && now - ts > 7 * 86400 * 1000) {
            return false;
          } else if (dateRange === '30d' && now - ts > 30 * 86400 * 1000) {
            return false;
          }
        }
      }

      if (q) {
        const hit =
          m.productName.toLowerCase().includes(q) ||
          m.productSku.toLowerCase().includes(q) ||
          (m.note?.toLowerCase().includes(q) ?? false) ||
          (m.performedByName?.toLowerCase().includes(q) ?? false) ||
          m.id.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [movements, searchQuery, typeFilter, dateRange, productFilter]);

  const handleExportCsv = () => {
    const header = isDemoMode
      ? [
          'Movement ID',
          'Timestamp',
          'SKU',
          'Product',
          'Type',
          'Quantity',
          'Previous Stock',
          'New Stock',
          'Note',
          'Performed By',
        ]
      : ['Movement ID', 'Timestamp', 'SKU', 'Product', 'Type', 'Quantity', 'Note', 'Performed By'];
    const escapeCell = (val: string | number | null | undefined) => {
      const text = val === null || val === undefined ? '' : String(val);
      return `"${text.replace(/"/g, '""')}"`;
    };
    const rows = filteredMovements.map((m) =>
      (isDemoMode
        ? [
            m.id,
            m.createdAt,
            m.productSku,
            m.productName,
            m.movementType,
            m.quantity,
            m.previousStock,
            m.newStock,
            m.note,
            m.performedByName,
          ]
        : [
            m.id,
            m.createdAt,
            m.productSku,
            m.productName,
            m.movementType,
            m.quantity,
            m.note,
            m.performedByName,
          ]
      )
        .map(escapeCell)
        .join(','),
    );
    const csvContent = [header.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'ALL' ||
    dateRange !== 'all' ||
    productFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Movement History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Immutable audit trail of all Stock IN and Stock OUT transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredMovements.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters */}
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
              placeholder="Search product, SKU, note, operator, or ID..."
              aria-label="Search movement audit records"
              className="w-full rounded-lg border border-slate-300 pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filter by product"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="all">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
              aria-label="Filter by date range"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'All Types' },
                { id: 'IN', label: 'Stock IN' },
                { id: 'OUT', label: 'Stock OUT' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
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
              {filteredMovements.length} audit {filteredMovements.length === 1 ? 'record' : 'records'}
            </span>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('ALL');
                  setDateRange('all');
                  setProductFilter('all');
                }}
                className="font-sans font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Audit Table */}
      {isLoading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : filteredMovements.length === 0 ? (
        <EmptyState
          icon={History}
          title={hasFilters ? 'No matching audit records' : 'No movement history recorded'}
          description={
            hasFilters
              ? 'No stock movements matched your active search, type, or date filters.'
              : 'Every Stock IN and Stock OUT transaction will be logged here for auditing.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('ALL');
                  setDateRange('all');
                  setProductFilter('all');
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Clear Filters
              </button>
            ) : (
              <Link
                to="/stock-operations"
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Record Stock Operation
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Timestamp</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Quantity</th>
                    {isDemoMode ? (
                      <th className="py-3 px-4 text-right">Stock Change</th>
                    ) : null}
                    <th className="py-3 px-4">Note</th>
                    <th className="py-3 px-5">Performed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatAuditDate(m.createdAt)}
                      </td>
                      <td className="py-3 px-4 max-w-[230px]">
                        <p className="font-medium text-slate-900 truncate">{m.productName}</p>
                        <p className="text-xs font-mono text-slate-500 truncate">{m.productSku}</p>
                      </td>
                      <td className="py-3 px-4">
                        <MovementTypeIndicator type={m.movementType} />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                        <span
                          className={
                            m.movementType === 'IN' ? 'text-emerald-700' : 'text-amber-700'
                          }
                        >
                          {m.movementType === 'IN' ? '+' : '-'}
                          {m.quantity}
                        </span>
                      </td>
                      {isDemoMode ? (
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {m.previousStock !== null && m.newStock !== null
                            ? `${m.previousStock} → ${m.newStock}`
                            : '—'}
                        </td>
                      ) : null}
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[240px] truncate">
                        {m.note || '—'}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-700 whitespace-nowrap">
                        {m.performedByName || 'System'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Audit Cards */}
          <div className="md:hidden space-y-3">
            {filteredMovements.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      {formatAuditDate(m.createdAt)}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {m.productName}
                    </h3>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                      m.movementType === 'IN' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {m.movementType === 'IN' ? '+' : '-'}
                    {m.quantity}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <MovementTypeIndicator type={m.movementType} />
                  <span>By {m.performedByName || 'System'}</span>
                </div>

                {m.note ? (
                  <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">{m.note}</p>
                ) : null}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
