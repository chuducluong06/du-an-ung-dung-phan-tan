import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Edit3, Clock } from 'lucide-react';
import { formatCurrency } from '../../data/menuData';
import { estimateItemsPrepMinutes } from '../../utils/prepTimeUtils';

export default function OrderSummary({
  items = [],
  totalItems = 0,
  totalPrice = 0
}) {
  const prepEta = estimateItemsPrepMinutes(items);
  return (
    <div
      className="sticky-card"
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--border)'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          paddingBottom: '0.75rem',
          borderBottom: '1px solid var(--border)'
        }}
      >
        <h3
          style={{
            color: 'var(--primary)',
            fontSize: '1.2rem',
            fontWeight: '800',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem'
          }}
        >
          <ShoppingBag size={18} color="var(--accent)" />
          <span>Đơn hàng ({totalItems} món)</span>
        </h3>

        <Link
          to="/cart"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.85rem',
            color: 'var(--accent)',
            fontWeight: '600'
          }}
        >
          <Edit3 size={14} /> Sửa giỏ
        </Link>
      </div>

      {/* Danh sách món đã chọn */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
          marginBottom: '1.25rem',
          maxHeight: '300px',
          overflowY: 'auto',
          paddingRight: '4px'
        }}
      >
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '0.75rem',
              paddingBottom: '0.75rem',
              borderBottom: '1px solid rgba(1, 50, 48, 0.08)'
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: '700',
                  color: 'var(--primary)',
                  fontSize: '0.95rem',
                  marginBottom: '2px'
                }}
              >
                {item.name}
              </div>
              <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                {formatCurrency(item.price)} × <strong>{item.quantity}</strong>
              </div>
            </div>
            <div
              style={{
                fontWeight: '700',
                color: 'var(--primary)',
                fontSize: '0.95rem',
                whiteSpace: 'nowrap'
              }}
            >
              {formatCurrency(item.price * item.quantity)}
            </div>
          </div>
        ))}
      </div>

      {/* Tổng tiền */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          marginBottom: '1rem',
          fontSize: '0.925rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
          <span>Tạm tính</span>
          <strong style={{ color: 'var(--primary)' }}>{formatCurrency(totalPrice)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
          <span>Phí phục vụ bếp</span>
          <strong style={{ color: 'var(--status-ready)' }}>Miễn phí</strong>
        </div>
        {items.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={14} color="var(--accent)" /> Dự kiến hoàn thành
            </span>
            <strong style={{ color: 'var(--primary)' }}>{prepEta.label}</strong>
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '1rem',
          borderTop: '2px dashed var(--border)'
        }}
      >
        <span style={{ fontWeight: '700', fontSize: '1.05rem', color: 'var(--primary)' }}>
          Tổng thanh toán
        </span>
        <span style={{ fontWeight: '900', fontSize: '1.45rem', color: 'var(--accent)' }}>
          {formatCurrency(totalPrice)}
        </span>
      </div>
    </div>
  );
}
