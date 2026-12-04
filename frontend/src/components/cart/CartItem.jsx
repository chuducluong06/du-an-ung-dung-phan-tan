import React, { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../data/menuData';

export default function CartItem({
  item,
  onIncrease,
  onDecrease,
  onRemove,
  isLast = false
}) {
  const [imgError, setImgError] = useState(false);
  const fallbackImage = '/images/ga-doi-nuong.jpg';

  const subtotal = item.price * item.quantity;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.85rem',
        padding: '0.7rem 1rem',
        borderBottom: isLast ? 'none' : '1px solid rgba(1, 50, 48, 0.08)',
        flexWrap: 'wrap'
      }}
    >
      {/* Ảnh món thu gọn */}
      <img
        src={imgError ? fallbackImage : item.image}
        alt={item.name}
        onError={() => setImgError(true)}
        style={{
          width: '54px',
          height: '54px',
          objectFit: 'cover',
          borderRadius: 'var(--radius-sm)',
          flexShrink: 0,
          backgroundColor: '#eae2d3'
        }}
      />

      {/* Tên món & Đơn giá */}
      <div style={{ flex: '1 1 180px', minWidth: '140px' }}>
        <h3
          style={{
            fontSize: '0.95rem',
            fontWeight: '700',
            color: 'var(--primary)',
            lineHeight: '1.3',
            marginBottom: '2px'
          }}
        >
          {item.name}
        </h3>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {formatCurrency(item.price)}
        </div>
      </div>

      {/* Bộ điều chỉnh số lượng gọn */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          backgroundColor: 'var(--background)',
          padding: '3px',
          borderRadius: 'var(--radius-full)',
          border: '1px solid var(--border)'
        }}
      >
        <button
          type="button"
          onClick={() => onDecrease(item.id)}
          aria-label="Giảm số lượng"
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            backgroundColor: 'var(--white)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <Minus size={13} />
        </button>

        <span
          style={{
            minWidth: '24px',
            textAlign: 'center',
            fontWeight: '700',
            fontSize: '0.88rem',
            color: 'var(--primary)'
          }}
        >
          {item.quantity}
        </span>

        <button
          type="button"
          onClick={() => onIncrease(item.id)}
          aria-label="Tăng số lượng"
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent)',
            color: 'var(--white)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <Plus size={13} />
        </button>
      </div>

      {/* Thành tiền & Xóa */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginLeft: 'auto'
        }}
      >
        <div
          style={{
            minWidth: '92px',
            textAlign: 'right',
            fontSize: '0.98rem',
            fontWeight: '800',
            color: 'var(--accent)',
            whiteSpace: 'nowrap'
          }}
        >
          {formatCurrency(subtotal)}
        </div>

        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label="Xóa món"
          title="Xóa khỏi giỏ hàng"
          style={{
            width: '30px',
            height: '30px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            color: 'var(--status-cancelled)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.2s ease'
          }}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}
