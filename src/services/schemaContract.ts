/**
 * EXACT SUPABASE SCHEMA & RPC CONTRACT
 * ------------------------------------
 * Matches the existing Supabase PostgreSQL tables and RPC functions.
 * Do NOT modify, drop, or recreate database tables, columns, policies, or functions.
 */

export const SCHEMA_CONTRACT = {
  tables: {
    products: {
      name: 'products',
      columns: {
        id: 'id',
        name: 'name',
        sku: 'sku',
        category: 'category',
        unit: 'unit',
        currentStock: 'current_stock',
        minStockLevel: 'min_stock',
        createdAt: 'created_at',
      },
      selectColumns: 'id, name, sku, category, unit, current_stock, min_stock, created_at',
    },
    profiles: {
      name: 'profiles',
      columns: {
        id: 'id',
        fullName: 'full_name',
        role: 'role',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
      selectColumns: 'id, full_name, role, created_at, updated_at',
      lookupSelectColumns: 'id, full_name',
    },
    stockMovements: {
      name: 'stock_movements',
      columns: {
        id: 'id',
        productId: 'product_id',
        movementType: 'movement_type',
        quantity: 'quantity',
        note: 'note',
        performedBy: 'performed_by',
        createdAt: 'created_at',
      },
      selectColumns: 'id, product_id, movement_type, quantity, note, performed_by, created_at',
    },
  },
  rpcs: {
    // get_my_role() -> returns text
    getMyRole: {
      name: 'get_my_role',
    },
    // create_product_with_initial_stock(...) -> returns uuid
    createProductWithInitialStock: {
      name: 'create_product_with_initial_stock',
      params: {
        name: 'p_name',
        sku: 'p_sku',
        category: 'p_category',
        unit: 'p_unit',
        initialStock: 'p_initial_stock',
        minStock: 'p_min_stock',
      },
    },
    // record_stock_movement(...) -> returns integer
    recordStockMovement: {
      name: 'record_stock_movement',
      params: {
        productId: 'p_product_id',
        movementType: 'p_movement_type',
        quantity: 'p_quantity',
        note: 'p_note',
      },
    },
  },
} as const;
