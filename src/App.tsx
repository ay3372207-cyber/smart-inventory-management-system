import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { InventoryProvider } from './context/InventoryContext';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { LowStockAlertsPage } from './pages/LowStockAlertsPage';
import { MovementHistoryPage } from './pages/MovementHistoryPage';
import { ProductsPage } from './pages/ProductsPage';
import { StockOperationsPage } from './pages/StockOperationsPage';

function ProtectedShell({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <InventoryProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedShell>
                  <DashboardPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/products"
              element={
                <ProtectedShell>
                  <ProductsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/stock-operations"
              element={
                <ProtectedShell>
                  <StockOperationsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/low-stock"
              element={
                <ProtectedShell>
                  <LowStockAlertsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/movements"
              element={
                <ProtectedShell>
                  <MovementHistoryPage />
                </ProtectedShell>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </InventoryProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
