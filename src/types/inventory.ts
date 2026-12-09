export type UserRole = 'owner' | 'assistant' | 'unknown';

export type MovementType = 'IN' | 'OUT';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStockLevel: number;
  createdAt?: string;
  // Demo-mode-only optional metadata (not present in live public.products)
  description?: string;
  unitPrice?: number | null;
  updatedAt?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  movementType: MovementType;
  quantity: number;
  note?: string;
  performedById?: string;
  performedByName?: string;
  createdAt: string;
  // Demo-mode-only optional metadata (not present in live public.stock_movements)
  previousStock?: number | null;
  newStock?: number | null;
}

export interface CreateProductInput {
  name: string;
  sku: string;
  category: string;
  unit: string;
  initialStock: number;
  minStockLevel: number;
  // Demo-mode-only optional fields (never sent to live RPC)
  unitPrice?: number;
  description?: string;
}

export interface RecordMovementInput {
  productId: string;
  movementType: MovementType;
  quantity: number;
  note?: string;
}

export interface ServiceResult<T> {
  data: T | null;
  error: string | null;
  isDemo: boolean;
}
