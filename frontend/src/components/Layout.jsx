import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, X } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import AmbientBackground from './AmbientBackground';
import FloatingCartBar from './FloatingCartBar';
import { useCart } from '../context/CartContext';
import {
  captureTableFromSearch,
  clearScannedTable,
  getScannedTable,
  subscribeTableSession
} from '../utils/tableSession';

export default function Layout({ children }) {
  const { totalItems } = useCart();
  const location = useLocation();
  const [scannedTable, setScannedTable] = useState(() =>
    captureTableFromSearch(location.search)
  );

  useEffect(() => {
    const captured = captureTableFromSearch(location.search);
    setScannedTable(captured);
  }, [location.search]);

  useEffect(() => {
    return subscribeTableSession(() => {
      setScannedTable(getScannedTable());
    });
  }, []);

  const isKitchenRoute = location.pathname.startsWith('/kitchen');

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        backgroundColor: 'var(--background)',
        position: 'relative',
        overflowX: 'clip'
      }}
    >
      <AmbientBackground />

      <Navbar cartCount={totalItems} />

      <main
        style={{
          flex: 1,
          paddingTop: '1.5rem',
          paddingBottom: '2.5rem',
          position: 'relative',
          zIndex: 1
        }}
      >
        <div className="container">
          {scannedTable && !isKitchenRoute && (
            <div
              className="fade-in"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'rgba(1, 50, 48, 0.08)',
                border: '1px solid rgba(1, 50, 48, 0.2)',
                color: 'var(--primary)',
                padding: '0.35rem 0.85rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.82rem',
                fontWeight: '700',
                marginBottom: '0.9rem'
              }}
            >
              <MapPin size={14} color="var(--accent)" />
              <span>
                Đang gọi món tại <strong style={{ color: 'var(--accent)' }}>{scannedTable}</strong> (tự điền khi thanh toán)
              </span>
              <button
                type="button"
                onClick={clearScannedTable}
                aria-label="Bỏ chọn bàn QR"
                style={{
                  color: 'var(--text-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  marginLeft: '0.2rem'
                }}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {children}
        </div>
      </main>

      <FloatingCartBar />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Footer />
      </div>
    </div>
  );
}
