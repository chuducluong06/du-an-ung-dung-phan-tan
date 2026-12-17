import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Clock, Flame, Minus, Plus, ShoppingBag } from 'lucide-react';
import Button from '../Button';
import { formatCurrency } from '../../data/menuData';
import { useCart } from '../../context/CartContext';

export default function FoodDetailModal({ item, onClose }) {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();

  useEffect(() => {
    setQuantity(1);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose && onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const handleConfirmAdd = () => {
    addToCart(item, quantity);
    onClose && onClose();
  };

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(1, 50, 48, 0.58)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1100
      }}
    >
      <div
        className="fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border)',
          position: 'relative'
        }}
      >
        {/* Nút đóng */}
        <button
          type="button"
          className="touch-icon-btn"
          onClick={onClose}
          aria-label="Đóng chi tiết món"
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            zIndex: 5,
            borderRadius: '50%',
            backgroundColor: 'rgba(1, 50, 48, 0.78)',
            color: 'var(--white)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={20} />
        </button>

        {/* Ảnh lớn món ăn */}
        <div style={{ position: 'relative', width: '100%', height: '260px', backgroundColor: '#eae2d3' }}>
          <img
            src={item.image}
            alt={item.name}
            decoding="async"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {item.isPopular && (
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                backgroundColor: 'var(--accent)',
                color: 'var(--white)',
                padding: '5px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.78rem',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Flame size={14} /> Bán chạy
            </div>
          )}
          <div
            style={{
              position: 'absolute',
              bottom: '12px',
              right: '12px',
              backgroundColor: 'rgba(1, 50, 48, 0.8)',
              color: 'var(--white)',
              padding: '4px 10px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <Clock size={13} /> {item.prepTime || '10-15 phút'}
          </div>
        </div>

        {/* Nội dung chi tiết */}
        <div style={{ padding: '1.35rem 1.5rem 1.5rem' }}>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: '700',
              color: 'var(--accent)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}
          >
            {item.category}
          </span>

          <h2
            style={{
              color: 'var(--primary)',
              fontSize: '1.45rem',
              fontWeight: '800',
              margin: '4px 0 0.65rem',
              lineHeight: '1.25'
            }}
          >
            {item.name}
          </h2>

          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.95rem',
              lineHeight: '1.65',
              marginBottom: '1.25rem'
            }}
          >
            {item.description}
          </p>

          {/* Chọn số lượng & Giá */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.85rem 1rem',
              backgroundColor: 'var(--background)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Đơn giá</div>
              <div style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--primary)' }}>
                {formatCurrency(item.price)}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                backgroundColor: 'var(--white)',
                padding: '4px',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--border)'
              }}
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Giảm số lượng"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--background)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Minus size={15} />
              </button>
              <span style={{ minWidth: '28px', textAlign: 'center', fontWeight: '800', color: 'var(--primary)' }}>
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tăng số lượng"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <Button
            variant="accent"
            size="lg"
            style={{ width: '100%' }}
            icon={<ShoppingBag size={18} />}
            onClick={handleConfirmAdd}
          >
            Thêm vào giỏ • {formatCurrency(item.price * quantity)}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
