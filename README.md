# Smart Inventory Management System

Enterprise inventory dashboard built with React, Vite, Tailwind CSS, React Router, Lucide React, and `@supabase/supabase-js` for **GLA University**.

## Pages & Capabilities

- **Login (`/login`)**: Supabase email/password authentication. When Supabase environment variables are absent, offers an explicitly labeled Preview Mode with sample UI data.
- **Dashboard (`/`)**: Total products, total stock units, low-stock count, 7-day Stock IN vs Stock OUT flow chart, category breakdown chart, recent movements table, and attention-required watchlist.
- **Products (`/products`)**: Live search, category and stock-status filters, sorting, responsive table/cards, and **Owner-only** product creation (`create_product_with_initial_stock` RPC).
- **Stock Operations (`/stock-operations`)**: Stock IN and Stock OUT recording through `record_stock_movement` RPC, client-side negative-stock prevention, projected stock impact, and clear database error reporting.
- **Low Stock Alerts (`/low-stock`)**: Threshold triage view with deficit calculations and 1-click restock actions.
- **Movement History (`/movements`)**: Full audit log with search, movement type, product, and date range filters plus CSV export.

## Supabase Integration & Schema Verification

All database access is isolated in `src/services/inventoryService.ts`, `src/services/supabaseClient.ts`, and `src/services/schemaContract.ts`.

Before connecting to your live Supabase project, verify the table columns and RPC parameter names in `src/services/schemaContract.ts`:

- **Tables**: `public.products`, `public.profiles`, `public.stock_movements`
- **RPC Functions**: `get_my_role`, `create_product_with_initial_stock`, `record_stock_movement`

Frontend code never edits `current_stock` directly and never exposes a `service_role` key.

## Local Setup

1. Copy `.env.example` to `.env` and fill in your public Supabase credentials:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL="https://your-project-id.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-supabase-anon-or-publishable-key"
   ```
2. Install dependencies and run the development server:
   ```bash
   npm install
   npm run dev
   ```

## Production Build & Deployment

```bash
npm run lint
npm run build
```

Deploy the generated `dist/` directory to any static host (Vercel, Netlify, Cloudflare Pages) with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configured as environment variables, and ensure SPA fallback routing redirects unknown paths to `/index.html`.
