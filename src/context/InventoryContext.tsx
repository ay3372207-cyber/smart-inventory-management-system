import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createProduct as createProductRequest,
  fetchProducts,
  fetchStockMovements,
  recordStockMovement as recordMovementRequest,
  resetDemoStore,
} from '../services/inventoryService';
import type {
  CreateProductInput,
  Product,
  RecordMovementInput,
  StockMovement,
} from '../types/inventory';
import { useAuth } from './AuthContext';

interface InventoryContextValue {
  products: Product[];
  movements: StockMovement[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  categories: string[];
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  totalStockUnits: number;
  refreshData: () => Promise<void>;
  createProduct: (
    input: CreateProductInput,
  ) => Promise<{ ok: boolean; error: string | null; productId?: string }>;
  recordMovement: (
    input: RecordMovementInput,
  ) => Promise<{ ok: boolean; error: string | null; resultingStock?: number | null }>;
  resetPreviewData: () => Promise<void>;
  clearError: () => void;
}

const InventoryContext = createContext<InventoryContextValue | undefined>(undefined);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user, isDemoMode } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!isAuthenticated) {
        setProducts([]);
        setMovements([]);
        return;
      }

      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      const prodRes = await fetchProducts();
      if (prodRes.error) {
        setError(prodRes.error);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const loadedProducts = prodRes.data ?? [];
      setProducts(loadedProducts);

      const movRes = await fetchStockMovements(loadedProducts);
      if (movRes.error) {
        setError(movRes.error);
      } else {
        setMovements(movRes.data ?? []);
      }

      setIsLoading(false);
      setIsRefreshing(false);
    },
    [isAuthenticated],
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const refreshData = useCallback(async () => {
    await loadAll(true);
  }, [loadAll]);

  const createProduct = useCallback(
    async (input: CreateProductInput) => {
      const role = user?.role ?? 'unknown';
      const res = await createProductRequest(input, role);
      if (res.error) {
        return { ok: false, error: res.error };
      }
      await loadAll(true);
      return { ok: true, error: null, productId: res.data?.id };
    },
    [user?.role, loadAll],
  );

  const recordMovement = useCallback(
    async (input: RecordMovementInput) => {
      const res = await recordMovementRequest(input, products, user);
      if (res.error) {
        return { ok: false, error: res.error };
      }
      await loadAll(true);
      return { ok: true, error: null, resultingStock: res.data?.resultingStock ?? null };
    },
    [products, user, loadAll],
  );

  const resetPreviewData = useCallback(async () => {
    if (!isDemoMode) return;
    resetDemoStore();
    await loadAll(true);
  }, [isDemoMode, loadAll]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => p.currentStock <= p.minStockLevel)
        .sort((a, b) => a.currentStock - b.currentStock),
    [products],
  );

  const outOfStockProducts = useMemo(
    () => products.filter((p) => p.currentStock <= 0),
    [products],
  );

  const totalStockUnits = useMemo(
    () => products.reduce((sum, p) => sum + p.currentStock, 0),
    [products],
  );

  const clearError = useCallback(() => setError(null), []);

  return (
    <InventoryContext.Provider
      value={{
        products,
        movements,
        isLoading,
        isRefreshing,
        error,
        categories,
        lowStockProducts,
        outOfStockProducts,
        totalStockUnits,
        refreshData,
        createProduct,
        recordMovement,
        resetPreviewData,
        clearError,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory(): InventoryContextValue {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error('useInventory must be used inside an InventoryProvider');
  }
  return ctx;
}
