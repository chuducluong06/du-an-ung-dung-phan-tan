import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import CartItem from './CartItem';
import { matchesSearch } from '../../utils/textUtils';

export default function CartList({
  items = [],
  onIncrease,
  onDecrease,
  onRemove
}) {
  const [search, setSearch] = useState('');

  const filteredItems = items.filter((item) => {
    return matchesSearch(item.name, search) || matchesSearch(item.category, search);
  });

  return (
    <div
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden'
      }}
    >
      {/* Thanh tiêu đề kèm ô tìm kiếm món ngay trong giỏ hàng */}
      <div
        style={{
          padding: '0.65rem 1rem',
          backgroundColor: 'rgba(1, 50, 48, 0.03)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.65rem'
        }}
      >
        <span style={{ fontSize: '0.84rem', fontWeight: '700', color: 'var(--primary)' }}>
          Món đã chọn ({filteredItems.length}/{items.length} loại)
        </span>

        <div style={{ position: 'relative', flex: '0 1 240px', width: '100%' }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none'
            }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm món trong giỏ..."
            style={{
              width: '100%',
              padding: '0.38rem 1.8rem 0.38rem 1.95rem',
              fontSize: '0.82rem',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--white)',
              color: 'var(--text)',
              outline: 'none'
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Xóa tìm kiếm"
              style={{
                position: 'absolute',
                right: '7px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Danh sách món */}
      <div style={{ maxHeight: '430px', overflowY: 'auto' }}>
        {filteredItems.length === 0 ? (
          <div
            style={{
              padding: '2rem 1rem',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.88rem'
            }}
          >
            Không tìm thấy món nào khớp với "<strong>{search}</strong>" trong giỏ hàng.
          </div>
        ) : (
          filteredItems.map((item, idx) => (
            <CartItem
              key={item.id}
              item={item}
              isLast={idx === filteredItems.length - 1}
              onIncrease={onIncrease}
              onDecrease={onDecrease}
              onRemove={onRemove}
            />
          ))
        )}
      </div>
    </div>
  );
}
