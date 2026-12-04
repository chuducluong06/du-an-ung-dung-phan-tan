import React, { useState, useRef, useEffect } from 'react';
import {
  Clock,
  User,
  Phone,
  FileText,
  Eye,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import Button from '../Button';
import { formatCurrency } from '../../data/menuData';

export default function OrderCard({
  order,
  onViewDetail,
  actions = null,
  quickAction = null
}) {
  const [expanded, setExpanded] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState({
    top: 'calc(100% + 6px)',
    maxHeight: '260px'
  });
  const cardRef = useRef(null);

  // Tự đóng dropdown khi bấm ra ngoài
  useEffect(() => {
    if (!expanded) return;
    const handleClickOutside = (e) => {
      if (cardRef.current && !cardRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [expanded]);

  const handleToggle = () => {
    if (!expanded && cardRef.current) {
      const cardRect = cardRef.current.getBoundingClientRect();
      const columnEl = cardRef.current.closest('.order-column');
      const colRect = columnEl ? columnEl.getBoundingClientRect() : null;

      // Tính khoảng trống thực tế bên dưới và bên trên (bên trong khung card trắng, dưới tiêu đề cột)
      const colTopLimit = colRect ? colRect.top + 64 : 80;
      const colBottomLimit = colRect ? colRect.bottom - 12 : window.innerHeight - 16;

      const spaceBelow = Math.max(0, colBottomLimit - cardRect.bottom - 6);
      const spaceAbove = Math.max(0, cardRect.top - colTopLimit - 6);

      const shouldOpenUp = spaceBelow < 235 && spaceAbove > spaceBelow;
      const available = shouldOpenUp ? spaceAbove : spaceBelow;

      setDropdownStyle(
        shouldOpenUp
          ? {
              bottom: 'calc(100% + 6px)',
              maxHeight: `${Math.max(160, Math.min(280, Math.floor(available)))}px`
            }
          : {
              top: 'calc(100% + 6px)',
              maxHeight: `${Math.max(160, Math.min(280, Math.floor(available)))}px`
            }
      );
    }
    setExpanded((prev) => !prev);
  };

  const createdTime = new Date(order.createdAt).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const totalItemCount = (order.items || []).reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  );

  return (
    <div
      ref={cardRef}
      className="fade-in"
      style={{
        position: 'relative',
        zIndex: expanded ? 40 : 1
      }}
    >
      {/* Hàng mã đơn gọn gàng 1 dòng kèm nút xử lý nhanh 1 chạm */}
      <div
        style={{
          width: '100%',
          padding: '0.45rem 0.6rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          backgroundColor: expanded ? 'rgba(255, 106, 31, 0.1)' : 'var(--background)',
          border: `1px solid ${expanded ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: expanded ? 'var(--shadow-md)' : 'var(--shadow-sm)',
          transition: 'all 0.2s ease'
        }}
      >
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={expanded}
          style={{
            flex: 1,
            minWidth: 0,
            padding: '0.2rem 0.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.45rem',
            textAlign: 'left',
            cursor: 'pointer',
            backgroundColor: 'transparent',
            border: 'none'
          }}
        >
          <strong
            style={{
              color: 'var(--primary)',
              fontSize: '0.92rem',
              fontWeight: '800',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {order.id}
          </strong>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '0.76rem',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap'
              }}
            >
              <Clock size={12} /> {createdTime}
            </span>
            {expanded ? (
              <ChevronUp size={15} color="var(--accent)" />
            ) : (
              <ChevronDown size={15} color="var(--primary)" />
            )}
          </div>
        </button>

        {quickAction && (
          <button
            type="button"
            disabled={quickAction.disabled}
            title={quickAction.title || quickAction.label}
            onClick={() => {
              setExpanded(false);
              quickAction.onClick && quickAction.onClick();
            }}
            style={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              padding: '0.32rem 0.58rem',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: quickAction.bgColor,
              color: 'var(--white)',
              fontSize: '0.75rem',
              fontWeight: '700',
              whiteSpace: 'nowrap',
              cursor: quickAction.disabled ? 'not-allowed' : 'pointer',
              opacity: quickAction.disabled ? 0.65 : 1,
              transition: 'opacity 0.18s ease'
            }}
          >
            {quickAction.icon}
            <span>{quickAction.label}</span>
          </button>
        )}
      </div>

      {/* Dropdown nổi gọn 100% bên trong khung card tổng */}
      {expanded && (
        <div
          className="fade-in"
          style={{
            position: 'absolute',
            ...dropdownStyle,
            left: 0,
            right: 0,
            zIndex: 50,
            overflowY: 'auto',
            padding: '0.7rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1.5px solid var(--accent)',
            backgroundColor: 'var(--white)',
            boxShadow: '0 10px 26px rgba(1, 50, 48, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
            fontSize: '0.82rem'
          }}
        >
          {/* Khách hàng & SĐT */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.4rem',
              paddingBottom: '0.35rem',
              borderBottom: '1px dashed var(--border)',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary)', fontWeight: '700' }}>
              <User size={13} color="var(--accent)" />
              <span>{order.customer?.name}</span>
              {order.diningType === 'takeaway' ? (
                <span
                  style={{
                    fontSize: '0.7rem',
                    backgroundColor: 'rgba(2, 132, 199, 0.12)',
                    color: 'var(--status-preparing)',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-full)'
                  }}
                >
                  Mang về
                </span>
              ) : order.tableNumber ? (
                <span
                  style={{
                    fontSize: '0.7rem',
                    backgroundColor: 'rgba(255, 106, 31, 0.12)',
                    color: 'var(--accent)',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-full)'
                  }}
                >
                  {order.tableNumber}
                </span>
              ) : null}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)', fontSize: '0.76rem' }}>
              <Phone size={11} color="var(--accent)" />
              <span>{order.customer?.phone}</span>
            </div>
          </div>

          {/* Danh sách từng món (cuộn gọn bên trong nếu nhiều món) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
              maxHeight: '95px',
              overflowY: 'auto',
              paddingRight: '2px'
            }}
          >
            {(order.items || []).map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '0.45rem'
                }}
              >
                <span style={{ color: 'var(--text)', lineHeight: '1.3' }}>
                  <strong style={{ color: 'var(--accent)' }}>{item.quantity}×</strong> {item.name}
                </span>
                <span style={{ color: 'var(--text-muted)', fontWeight: '600', whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                  {formatCurrency((item.price || 0) * (item.quantity || 1))}
                </span>
              </div>
            ))}
          </div>

          {/* Ghi chú cho bếp */}
          {order.note && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.3rem',
                fontSize: '0.75rem',
                color: 'var(--status-pending)',
                backgroundColor: 'rgba(217, 119, 6, 0.08)',
                padding: '0.3rem 0.5rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '500'
              }}
            >
              <FileText size={12} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{order.note}</span>
            </div>
          )}

          {/* Tổng tiền đặt bên trong dropdown */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '0.35rem',
              borderTop: '1px dashed var(--border)'
            }}
          >
            <span style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '0.8rem' }}>
              Tổng ({totalItemCount} món)
            </span>
            <strong style={{ color: 'var(--accent)', fontSize: '0.92rem' }}>
              {formatCurrency(order.total)}
            </strong>
          </div>

          {/* Nút thao tác trạng thái & Xem chi tiết */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {actions && (
              <div
                style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}
                onClick={() => setExpanded(false)}
              >
                {actions}
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setExpanded(false);
                onViewDetail && onViewDetail(order);
              }}
              icon={<Eye size={13} />}
              style={{
                width: '100%',
                padding: '0.3rem 0.55rem',
                fontSize: '0.78rem',
                whiteSpace: 'nowrap'
              }}
            >
              Chi tiết đơn
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
