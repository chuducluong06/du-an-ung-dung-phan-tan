import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import Layout from './components/Layout';
import Loading from './components/Loading';
import KitchenPinGate from './components/kitchen/KitchenPinGate';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import TrackingPage from './pages/TrackingPage';
import NotFoundPage from './pages/NotFoundPage';

// Tách bundle riêng cho khu vực Bếp & Lịch sử để khách đặt món tải trang nhanh hơn
const KitchenDashboard = lazy(() => import('./pages/KitchenDashboard'));
const KitchenHistoryPage = lazy(() => import('./pages/KitchenHistoryPage'));

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<Loading text="Đang tải giao diện..." />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/tracking" element={<TrackingPage />} />
              <Route path="/tracking/:id" element={<TrackingPage />} />
              <Route
                path="/kitchen"
                element={
                  <KitchenPinGate>
                    <KitchenDashboard />
                  </KitchenPinGate>
                }
              />
              <Route
                path="/kitchen/history"
                element={
                  <KitchenPinGate>
                    <KitchenHistoryPage />
                  </KitchenPinGate>
                }
              />
              <Route
                path="/kitchen/daily"
                element={
                  <KitchenPinGate>
                    <KitchenHistoryPage />
                  </KitchenPinGate>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </CartProvider>
  );
}
