import React from 'react';
import OrderCard from './OrderCard';

export default function OrderColumn({
  title,
  statusKey,
  color,
  badgeBg,
  orders = [],
  emptyText = 'Không có đơn hàng nào',
  onViewDetail,
  renderActions,
  renderQuickAction
}) {
  return (
    <div
      className="order-column"
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-md)',
        padding: '1.15rem',
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--border)',
        borderTop: `4px solid ${color}`,
        display: 'flex',
        flexDirection: 'column',
        minHeight: '460px'
      }}
    >
      {/* Tiêu đề cột & Bộ đếm */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          paddingBottom: '0.65rem',
          borderBottom: '1px solid var(--border)'
        }}
      >
        <h3 style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--primary)' }}>
          {title}
        </h3>
        <span
          style={{
            backgroundColor: badgeBg,
            color: color,
            padding: '2px 10px',
            borderRadius: 'var(--radius-full)',
            fontWeight: '800',
            fontSize: '0.8rem'
          }}
        >
          {orders.length} đơn
        </span>
      </div>

      {/* Danh sách đơn */}
      {orders.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            color: 'var(--text-muted)',
            fontSize: '0.875rem',
            padding: '2rem 0.75rem',
            border: '1px dashed var(--border)',
            borderRadius: 'var(--radius-md)'
          }}
        >
          {emptyText}
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem'
          }}
        >
          {orders.map((order) => (
            <OrderCard
              key={`${statusKey}-${order.id}`}
              order={order}
              onViewDetail={onViewDetail}
              actions={renderActions ? renderActions(order) : null}
              quickAction={renderQuickAction ? renderQuickAction(order) : null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
