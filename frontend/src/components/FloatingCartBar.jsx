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
            bottom: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 90,
            width: 'calc(100% - 2rem)',
            maxWidth: '490px'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              backgroundColor: 'var(--primary)',
              color: 'var(--white)',
              padding: '0.65rem 0.9rem 0.65rem 1.05rem',
              borderRadius: 'var(--radius-full)',
              boxShadow: '0 10px 28px rgba(1, 50, 48, 0.28)',
              border: '1.5px solid rgba(255, 106, 31, 0.55)'
            }}
          >
            <Link
              to="/cart"
              title="Xem chi tiết giỏ hàng"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                minWidth: 0,
                flex: 1,
                color: 'inherit'
              }}
            >
              <div
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '800',
                  fontSize: '0.88rem',
                  flexShrink: 0
                }}
              >
                {totalItems}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.74rem', color: '#b5c9c7', lineHeight: '1.1' }}>
                  Giỏ hàng
                </div>
                <div
                  style={{
                    fontSize: '0.96rem',
                    fontWeight: '800',
                    color: 'var(--white)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {formatCurrency(totalPrice)}
                </div>
              </div>
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
              <Link
                to="/cart"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  backgroundColor: 'transparent',
                  color: 'var(--white)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  padding: '0.42rem 0.72rem',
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
                  gap: '0.32rem',
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  padding: '0.44rem 0.88rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.84rem',
                  fontWeight: '800',
                  whiteSpace: 'nowrap'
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
          className="fade-in"
          style={{
            position: 'fixed',
            bottom: '22px',
            right: '20px',
            zIndex: 85,
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: 'var(--white)',
            color: 'var(--primary)',
            border: '1.5px solid var(--border)',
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
