import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, ArrowRight, ArrowUp } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../data/menuData';

export default function FloatingCartBar() {
  const { totalItems, totalPrice } = useCart();
  const { pathname } = useLocation();
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Chỉ hiện thanh giỏ hàng nổi ở Trang chủ & Thực đơn khi giỏ có món
  const showCartBar = totalItems > 0 && (pathname === '/' || pathname === '/menu');

  return (
    <>
      {showCartBar && (
        <div
          className="fade-in"
          style={{
            position: 'fixed',
            bottom: 'max(16px, env(safe-area-inset-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 90,
            width: 'calc(100% - 2rem)',
            maxWidth: '510px'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.65rem',
              background: 'rgba(13, 51, 46, 0.94)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              color: 'var(--white)',
              padding: '0.65rem 0.85rem 0.65rem 0.95rem',
              borderRadius: 'var(--radius-full)',
              boxShadow: '0 14px 36px rgba(7, 34, 30, 0.34)',
              border: '1.5px solid rgba(182, 131, 58, 0.65)'
            }}
          >
            <Link
              to="/cart"
              title="Xem chi tiết giỏ hàng"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                minWidth: 0,
                flex: 1,
                color: 'inherit'
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(135deg, #E2622D 0%, #BA4214 100%)',
                  color: 'var(--white)',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '800',
                  fontSize: '0.92rem',
                  flexShrink: 0,
                  boxShadow: '0 3px 10px rgba(217, 83, 30, 0.4)'
                }}
              >
                {totalItems}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.73rem', color: '#C9B799', lineHeight: '1.15', fontWeight: '600' }}>
                  Món đã chọn
                </div>
                <div
                  style={{
                    fontSize: '1.02rem',
                    fontWeight: '800',
                    color: 'var(--white)',
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {formatCurrency(totalPrice)}
                </div>
              </div>
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.42rem', flexShrink: 0 }}>
              <Link
                to="/cart"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.32rem',
                  backgroundColor: 'rgba(255, 253, 249, 0.08)',
                  color: 'var(--white)',
                  border: '1px solid rgba(255, 253, 249, 0.25)',
                  padding: '0.46rem 0.8rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.82rem',
                  fontWeight: '700',
                  whiteSpace: 'nowrap'
                }}
              >
                <ShoppingBag size={14} />
                <span>Giỏ</span>
              </Link>

              <Link
                to="/checkout"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'linear-gradient(135deg, #E2622D 0%, #C64616 100%)',
                  color: 'var(--white)',
                  padding: '0.48rem 0.95rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.84rem',
                  fontWeight: '800',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 4px 12px rgba(217, 83, 30, 0.35)'
                }}
              >
                <span>Đặt ngay</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
          className="fade-in btn"
          style={{
            position: 'fixed',
            bottom: showCartBar ? '86px' : '22px',
            right: '20px',
            zIndex: 85,
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            backgroundColor: 'var(--white)',
            color: 'var(--primary)',
            border: '1.5px solid var(--border-strong)',
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <ArrowUp size={19} />
        </button>
      )}
    </>
  );
}
