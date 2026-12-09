import type { Session } from '@supabase/supabase-js';
import {
  DEMO_PROFILE,
  INITIAL_DEMO_MOVEMENTS,
  INITIAL_DEMO_PRODUCTS,
} from '../data/demoData';
import type {
  CreateProductInput,
  MovementType,
  Product,
  RecordMovementInput,
  ServiceResult,
  StockMovement,
  UserProfile,
  UserRole,
} from '../types/inventory';
import { SCHEMA_CONTRACT } from './schemaContract';
import { isSupabaseConfigured, supabase } from './supabaseClient';

type RawRow = Record<string, unknown>;

// In-memory preview store (active ONLY when Supabase is not configured)
let demoProducts: Product[] = [...INITIAL_DEMO_PRODUCTS];
let demoMovements: StockMovement[] = [...INITIAL_DEMO_MOVEMENTS];

function str(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function normalizeRole(raw: unknown): UserRole {
  const value = str(raw).trim().toLowerCase();
  if (value === 'owner') return 'owner';
  if (value === 'assistant') return 'assistant';
  return 'unknown';
}

function mapProductRow(row: RawRow): Product {
  const c = SCHEMA_CONTRACT.tables.products.columns;
  return {
    id: str(row[c.id]),
    sku: str(row[c.sku], 'NO-SKU'),
    name: str(row[c.name], 'Unnamed Product'),
    category: str(row[c.category], 'General'),
    unit: str(row[c.unit], 'units'),
    currentStock: num(row[c.currentStock], 0),
    minStockLevel: num(row[c.minStockLevel], 0),
    createdAt: str(row[c.createdAt]),
  };
}

function mapMovementRow(
  row: RawRow,
  productLookup: Map<string, Product>,
  profileLookup: Map<string, string>,
): StockMovement {
  const c = SCHEMA_CONTRACT.tables.stockMovements.columns;
  const productId = str(row[c.productId]);
  const product = productLookup.get(productId);
  const rawType = str(row[c.movementType]).toUpperCase();
  const movementType: MovementType = rawType === 'OUT' ? 'OUT' : 'IN';
  const performedById = str(row[c.performedBy]);

  return {
    id: str(row[c.id]),
    productId,
    productName: product?.name || `Product ${productId.slice(0, 8)}`,
    productSku: product?.sku || '—',
    movementType,
    quantity: Math.abs(num(row[c.quantity], 0)),
    note: str(row[c.note]),
    performedById,
    performedByName:
      profileLookup.get(performedById) ||
      (performedById ? `User ${performedById.slice(0, 8)}` : 'System'),
    createdAt: str(row[c.createdAt], new Date().toISOString()),
    previousStock: null,
    newStock: null,
  };
}

export function formatSupabaseError(err: unknown): string {
  if (!err) return 'An unexpected database error occurred.';
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    const e = err as { message?: string; details?: string; hint?: string; code?: string };
    const parts = [e.message, e.details, e.hint].filter(Boolean);
    if (parts.length > 0) {
      return e.code ? `[${e.code}] ${parts.join(' — ')}` : parts.join(' — ');
    }
  }
  return 'Database request failed. Verify schema configuration and permissions.';
}

/**
 * Auth & Profile Services
 */
export async function getCurrentSession(): Promise<Session | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<ServiceResult<UserProfile>> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error:
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect.',
      isDemo: true,
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return {
      data: null,
      error: error?.message ?? 'Unable to sign in with the provided credentials.',
      isDemo: false,
    };
  }

  return fetchUserProfile(data.user.id, data.user.email ?? email);
}

export interface SignUpResult {
  requiresEmailConfirmation: boolean;
  profile: UserProfile | null;
}

export async function signUpWithEmail(
  fullName: string,
  email: string,
  password: string,
): Promise<ServiceResult<SignUpResult>> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error:
        'Registration requires live Supabase Authentication. Demo mode does not support creating accounts.',
      isDemo: true,
    };
  }

  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();

  const { data, error } = await supabase.auth.signUp({
    email: trimmedEmail,
    password,
    options: {
      data: {
        full_name: trimmedName,
      },
      emailRedirectTo:
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined,
    },
  });

  if (error || !data.user) {
    return {
      data: null,
      error: error?.message ?? 'Unable to create account with the provided details.',
      isDemo: false,
    };
  }

  // Supabase returns empty identities when an account already exists and email confirmation is enabled
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return {
      data: null,
      error: 'An account with this email address already exists. Please sign in instead.',
      isDemo: false,
    };
  }

  // Email confirmation is enabled in Supabase: wait for user verification before signing in
  if (!data.session) {
    return {
      data: { requiresEmailConfirmation: true, profile: null },
      error: null,
      isDemo: false,
    };
  }

  // Session is immediately active: load profile created by database trigger
  const profileTable = SCHEMA_CONTRACT.tables.profiles;
  let profileRes = await fetchUserProfile(data.user.id, data.user.email ?? trimmedEmail);

  // If no profile creation trigger created a row yet, attempt safe self-profile insert with default 'assistant' role
  if (!profileRes.error && profileRes.data && profileRes.data.role === 'unknown') {
    const { data: existingRow } = await supabase
      .from(profileTable.name)
      .select(profileTable.columns.id)
      .eq(profileTable.columns.id, data.user.id)
      .maybeSingle();

    if (!existingRow) {
      await supabase.from(profileTable.name).insert({
        [profileTable.columns.id]: data.user.id,
        [profileTable.columns.fullName]: trimmedName,
        [profileTable.columns.role]: 'assistant',
      });
      profileRes = await fetchUserProfile(data.user.id, data.user.email ?? trimmedEmail);
    }
  }

  if (profileRes.error || !profileRes.data) {
    return {
      data: null,
      error: profileRes.error ?? 'Account created, but profile could not be loaded.',
      isDemo: false,
    };
  }

  return {
    data: {
      requiresEmailConfirmation: false,
      profile: profileRes.data,
    },
    error: null,
    isDemo: false,
  };
}

export async function signOutUser(): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase.auth.signOut();
  return { error: error ? error.message : null };
}

/**
 * Reads user's actual role from public.profiles (without profiles.email)
 * and falls back to / verifies with get_my_role() RPC returning text.
 */
export async function fetchUserProfile(
  userId: string,
  authEmail = '',
): Promise<ServiceResult<UserProfile>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: DEMO_PROFILE, error: null, isDemo: true };
  }

  const profileTable = SCHEMA_CONTRACT.tables.profiles;
  const [{ data: profileRow, error: profileError }, { data: rpcRole, error: rpcError }] =
    await Promise.all([
      supabase
        .from(profileTable.name)
        .select(profileTable.selectColumns)
        .eq(profileTable.columns.id, userId)
        .maybeSingle(),
      supabase.rpc(SCHEMA_CONTRACT.rpcs.getMyRole.name),
    ]);

  if (profileError && rpcError) {
    return {
      data: null,
      error: `Failed to read profile from public.${profileTable.name} and ${SCHEMA_CONTRACT.rpcs.getMyRole.name}(): ${formatSupabaseError(profileError)}`,
      isDemo: false,
    };
  }

  const row = (profileRow ?? null) as RawRow | null;
  const roleFromProfile = normalizeRole(row?.[profileTable.columns.role]);
  const roleFromRpc = normalizeRole(rpcRole);
  const resolvedRole: UserRole = roleFromRpc !== 'unknown' ? roleFromRpc : roleFromProfile;

  const profile: UserProfile = {
    id: userId,
    email: authEmail,
    fullName:
      str(row?.[profileTable.columns.fullName]) ||
      authEmail.split('@')[0] ||
      'Team Member',
    role: resolvedRole,
    createdAt: str(row?.[profileTable.columns.createdAt]),
    updatedAt: str(row?.[profileTable.columns.updatedAt]),
  };

  return { data: profile, error: null, isDemo: false };
}

/**
 * Products Services
 */
export async function fetchProducts(): Promise<ServiceResult<Product[]>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [...demoProducts], error: null, isDemo: true };
  }

  const t = SCHEMA_CONTRACT.tables.products;
  const { data, error } = await supabase
    .from(t.name)
    .select(t.selectColumns)
    .order(t.columns.name, { ascending: true });

  if (error) {
    return {
      data: null,
      error: `Failed to fetch public.${t.name}: ${formatSupabaseError(error)}`,
      isDemo: false,
    };
  }

  return {
    data: (data ?? []).map((row) => mapProductRow(row as RawRow)),
    error: null,
    isDemo: false,
  };
}

/**
 * Creates a product ONLY via the existing `create_product_with_initial_stock` RPC.
 * Sends strictly: p_name, p_sku, p_category, p_unit, p_initial_stock, p_min_stock.
 * Returns the created product UUID.
 */
export async function createProduct(
  input: CreateProductInput,
  role: UserRole,
): Promise<ServiceResult<{ id: string }>> {
  if (role !== 'owner') {
    return {
      data: null,
      error: 'Permission denied: only users with the "owner" role can create new products.',
      isDemo: !isSupabaseConfigured,
    };
  }

  if (input.initialStock < 0 || input.minStockLevel < 0) {
    return {
      data: null,
      error: 'Initial stock and minimum stock level cannot be negative.',
      isDemo: !isSupabaseConfigured,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    const duplicate = demoProducts.some(
      (p) => p.sku.toLowerCase() === input.sku.trim().toLowerCase(),
    );
    if (duplicate) {
      return {
        data: null,
        error: `A demo product with SKU "${input.sku.trim()}" already exists.`,
        isDemo: true,
      };
    }

    const nowIso = new Date().toISOString();
    const newProductId = `prod-${Date.now()}`;
    const newProduct: Product = {
      id: newProductId,
      sku: input.sku.trim().toUpperCase(),
      name: input.name.trim(),
      category: input.category.trim(),
      unit: input.unit.trim() || 'units',
      unitPrice: input.unitPrice ?? null,
      currentStock: input.initialStock,
      minStockLevel: input.minStockLevel,
      description: input.description?.trim() ?? '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    demoProducts = [newProduct, ...demoProducts];

    if (input.initialStock > 0) {
      demoMovements = [
        {
          id: `mov-${Date.now()}`,
          productId: newProduct.id,
          productName: newProduct.name,
          productSku: newProduct.sku,
          movementType: 'IN',
          quantity: input.initialStock,
          previousStock: 0,
          newStock: input.initialStock,
          note: 'Initial stock on product creation',
          performedById: DEMO_PROFILE.id,
          performedByName: DEMO_PROFILE.fullName,
          createdAt: nowIso,
        },
        ...demoMovements,
      ];
    }

    return { data: { id: newProductId }, error: null, isDemo: true };
  }

  const rpc = SCHEMA_CONTRACT.rpcs.createProductWithInitialStock;
  const payload = {
    [rpc.params.name]: input.name.trim(),
    [rpc.params.sku]: input.sku.trim(),
    [rpc.params.category]: input.category.trim(),
    [rpc.params.unit]: input.unit.trim() || 'units',
    [rpc.params.initialStock]: input.initialStock,
    [rpc.params.minStock]: input.minStockLevel,
  };

  const { data, error } = await supabase.rpc(rpc.name, payload);
  if (error) {
    return {
      data: null,
      error: `RPC ${rpc.name} failed: ${formatSupabaseError(error)}`,
      isDemo: false,
    };
  }

  const createdUuid = typeof data === 'string' ? data : str(data);
  return { data: { id: createdUuid }, error: null, isDemo: false };
}

/**
 * Stock Movements Services
 */
export async function fetchStockMovements(
  existingProducts?: Product[],
): Promise<ServiceResult<StockMovement[]>> {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [...demoMovements], error: null, isDemo: true };
  }

  const t = SCHEMA_CONTRACT.tables.stockMovements;
  const profileTable = SCHEMA_CONTRACT.tables.profiles;

  const [movementsRes, productsList, profilesRes] = await Promise.all([
    supabase
      .from(t.name)
      .select(t.selectColumns)
      .order(t.columns.createdAt, { ascending: false })
      .limit(250),
    existingProducts ? Promise.resolve(existingProducts) : fetchProducts().then((r) => r.data ?? []),
    supabase.from(profileTable.name).select(profileTable.lookupSelectColumns),
  ]);

  if (movementsRes.error) {
    return {
      data: null,
      error: `Failed to fetch public.${t.name}: ${formatSupabaseError(movementsRes.error)}`,
      isDemo: false,
    };
  }

  const productLookup = new Map<string, Product>();
  for (const p of productsList) {
    productLookup.set(p.id, p);
  }

  const profileLookup = new Map<string, string>();
  if (!profilesRes.error && profilesRes.data) {
    for (const row of profilesRes.data as RawRow[]) {
      const id = str(row[profileTable.columns.id]);
      const name = str(row[profileTable.columns.fullName]);
      if (id && name) profileLookup.set(id, name);
    }
  }

  const mapped = (movementsRes.data ?? []).map((row) =>
    mapMovementRow(row as RawRow, productLookup, profileLookup),
  );

  return { data: mapped, error: null, isDemo: false };
}

/**
 * Records Stock IN or Stock OUT strictly through the existing `record_stock_movement` RPC.
 * Sends strictly: p_product_id, p_movement_type, p_quantity, p_note.
 * Returns the integer returned by the RPC.
 * NEVER directly updates `products.current_stock`.
 */
export async function recordStockMovement(
  input: RecordMovementInput,
  currentProducts: Product[],
  actor?: UserProfile | null,
): Promise<ServiceResult<{ resultingStock: number | null }>> {
  if (!input.productId) {
    return { data: null, error: 'Please select a product.', isDemo: !isSupabaseConfigured };
  }
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    return {
      data: null,
      error: 'Quantity must be a whole number greater than zero.',
      isDemo: !isSupabaseConfigured,
    };
  }

  const target = currentProducts.find((p) => p.id === input.productId);
  if (target && input.movementType === 'OUT' && input.quantity > target.currentStock) {
    return {
      data: null,
      error: `Insufficient stock for ${target.name}: requested ${input.quantity} ${target.unit}, only ${target.currentStock} ${target.unit} available.`,
      isDemo: !isSupabaseConfigured,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    if (!target) {
      return { data: null, error: 'Selected product was not found.', isDemo: true };
    }
    const delta = input.movementType === 'IN' ? input.quantity : -input.quantity;
    const nextStock = target.currentStock + delta;
    if (nextStock < 0) {
      return {
        data: null,
        error: 'Operation blocked: resulting stock cannot be negative.',
        isDemo: true,
      };
    }

    const nowIso = new Date().toISOString();
    demoProducts = demoProducts.map((p) =>
      p.id === target.id ? { ...p, currentStock: nextStock, updatedAt: nowIso } : p,
    );

    const newMovement: StockMovement = {
      id: `mov-${Date.now()}`,
      productId: target.id,
      productName: target.name,
      productSku: target.sku,
      movementType: input.movementType,
      quantity: input.quantity,
      previousStock: target.currentStock,
      newStock: nextStock,
      note: input.note?.trim() || 'Manual stock operation',
      performedById: actor?.id ?? DEMO_PROFILE.id,
      performedByName: actor?.fullName ?? DEMO_PROFILE.fullName,
      createdAt: nowIso,
    };
    demoMovements = [newMovement, ...demoMovements];
    return { data: { resultingStock: nextStock }, error: null, isDemo: true };
  }

  const rpc = SCHEMA_CONTRACT.rpcs.recordStockMovement;
  const payload = {
    [rpc.params.productId]: input.productId,
    [rpc.params.movementType]: input.movementType,
    [rpc.params.quantity]: input.quantity,
    [rpc.params.note]: input.note?.trim() || '',
  };

  const { data, error } = await supabase.rpc(rpc.name, payload);
  if (error) {
    return {
      data: null,
      error: `RPC ${rpc.name} failed: ${formatSupabaseError(error)}`,
      isDemo: false,
    };
  }

  const resultingStock =
    typeof data === 'number' && !Number.isNaN(data)
      ? data
      : typeof data === 'string' && data.trim() !== '' && !Number.isNaN(Number(data))
        ? Number(data)
        : null;

  return { data: { resultingStock }, error: null, isDemo: false };
}

export function resetDemoStore(): void {
  demoProducts = [...INITIAL_DEMO_PRODUCTS];
  demoMovements = [...INITIAL_DEMO_MOVEMENTS];
}
