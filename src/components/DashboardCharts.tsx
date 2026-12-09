import { BarChart3, Layers } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Product, StockMovement } from '../types/inventory';
import { EmptyState } from './EmptyState';

interface DayFlow {
  dateKey: string;
  label: string;
  inQty: number;
  outQty: number;
}

export function MovementFlowChart({ movements }: { movements: StockMovement[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const days = useMemo<DayFlow[]>(() => {
    const result: DayFlow[] = [];
    const today = new Date();
    const map = new Map<string, { inQty: number; outQty: number }>();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      map.set(key, { inQty: 0, outQty: 0 });
      result.push({
        dateKey: key,
        label: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }),
        inQty: 0,
        outQty: 0,
      });
    }

    for (const m of movements) {
      const key = m.createdAt.slice(0, 10);
      const bucket = map.get(key);
      if (bucket) {
        if (m.movementType === 'IN') bucket.inQty += m.quantity;
        else bucket.outQty += m.quantity;
      }
    }

    return result.map((d) => {
      const counts = map.get(d.dateKey)!;
      return { ...d, inQty: counts.inQty, outQty: counts.outQty };
    });
  }, [movements]);

  const maxVal = useMemo(() => {
    const peak = days.reduce((acc, d) => Math.max(acc, d.inQty, d.outQty), 0);
    return Math.max(peak, 10);
  }, [days]);

  const hasData = days.some((d) => d.inQty > 0 || d.outQty > 0);

  if (!hasData) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">7-Day Stock Flow</h2>
            <p className="text-xs text-slate-500 mt-0.5">Daily Stock IN vs Stock OUT volume</p>
          </div>
        </div>
        <EmptyState
          icon={BarChart3}
          title="No recent stock flow"
          description="Movements recorded over the last 7 days will appear here as Stock IN and Stock OUT bars."
        />
      </div>
    );
  }

  const chartHeight = 180;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">7-Day Stock Flow</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Units received (Stock IN) compared to units dispatched (Stock OUT)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" aria-hidden="true" />
            <span>Stock IN</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" aria-hidden="true" />
            <span>Stock OUT</span>
          </span>
        </div>
      </div>

      <div className="relative">
        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end pt-6" style={{ height: chartHeight + 48 }}>
          {days.map((day, idx) => {
            const inHeight = Math.round((day.inQty / maxVal) * chartHeight);
            const outHeight = Math.round((day.outQty / maxVal) * chartHeight);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={day.dateKey}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative flex flex-col items-center h-full justify-end group"
              >
                {isHovered ? (
                  <div className="absolute -top-2 z-10 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs whitespace-nowrap shadow-md pointer-events-none">
                    <p className="font-medium">{day.label}</p>
                    <p className="font-mono tabular-nums text-emerald-300">IN: +{day.inQty}</p>
                    <p className="font-mono tabular-nums text-amber-300">OUT: -{day.outQty}</p>
                  </div>
                ) : null}

                <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-[180px] border-b border-slate-200 pb-0.5">
                  <div
                    className="w-3 sm:w-4 bg-emerald-600 rounded-t transition-opacity group-hover:opacity-90"
                    style={{ height: `${Math.max(inHeight, day.inQty > 0 ? 4 : 0)}px` }}
                    title={`Stock IN: ${day.inQty}`}
                  />
                  <div
                    className="w-3 sm:w-4 bg-amber-600 rounded-t transition-opacity group-hover:opacity-90"
                    style={{ height: `${Math.max(outHeight, day.outQty > 0 ? 4 : 0)}px` }}
                    title={`Stock OUT: ${day.outQty}`}
                  />
                </div>
                <span className="mt-2 text-[11px] text-slate-500 font-mono tabular-nums truncate max-w-full">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CategoryStockChart({ products }: { products: Product[] }) {
  const breakdown = useMemo(() => {
    const map = new Map<string, { units: number; skuCount: number; lowCount: number }>();
    for (const p of products) {
      const cat = p.category || 'General';
      const entry = map.get(cat) ?? { units: 0, skuCount: 0, lowCount: 0 };
      entry.units += p.currentStock;
      entry.skuCount += 1;
      if (p.currentStock <= p.minStockLevel) entry.lowCount += 1;
      map.set(cat, entry);
    }

    return Array.from(map.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.units - a.units);
  }, [products]);

  const totalUnits = useMemo(
    () => breakdown.reduce((sum, item) => sum + item.units, 0),
    [breakdown],
  );

  if (breakdown.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">Stock by Category</h2>
          <p className="text-xs text-slate-500 mt-0.5">Distribution of available inventory</p>
        </div>
        <EmptyState
          icon={Layers}
          title="No categories available"
          description="Category stock distribution will appear once products are registered in the catalog."
        />
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-slate-900">Stock by Category</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Unit distribution across active product categories
        </p>
      </div>

      <div className="space-y-4">
        {breakdown.map((item) => {
          const pct = totalUnits > 0 ? Math.round((item.units / totalUnits) * 100) : 0;
          return (
            <div key={item.category} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-slate-900 truncate">{item.category}</span>
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    {item.skuCount} {item.skuCount === 1 ? 'SKU' : 'SKUs'}
                    {item.lowCount > 0 ? ` · ${item.lowCount} low` : ''}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap shrink-0">
                  {item.units.toLocaleString()} units ({pct}%)
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-slate-900 transition-all duration-300"
                  style={{ width: `${Math.max(pct, item.units > 0 ? 3 : 0)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
