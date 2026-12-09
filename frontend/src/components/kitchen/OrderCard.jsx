import React, { useState, useRef, useEffect } from 'react';
import {
  Clock,
  User,
  Phone,
  FileText,
  Eye,
  ChevronDown,
  ChevronUp,
  AlertTriangle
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
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [dropdownStyle, setDropdownStyle] = useState({
    top: 'calc(100% + 6px)',
    maxHeight: '260px'
  });
  const cardRef = useRef(null);

  const isActiveTicket = order.status === 'Pending' || order.status === 'Preparing';

  // Cập nhật thời gian chờ mỗi 30 giây cho đơn đang mở (KDS aging indicator)
  useEffect(() => {
    if (!isActiveTicket) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isActiveTicket]);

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

  const createdMs = new Date(order.createdAt).getTime();
  const elapsedMinutes = Number.isFinite(createdMs)
    ? Math.max(0, Math.floor((nowMs - createdMs) / 60000))
    : 0;

  const isUrgent = isActiveTicket && elapsedMinutes >= 20;
  const isWarning = isActiveTicket && elapsedMinutes >= 10 && elapsedMinutes < 20;

  const createdTime = new Date(order.createdAt).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const totalItemCount = (order.items || []).reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  );

  const ticketBorderColor = expanded
    ? 'var(--accent)'
    : isUrgent
    ? 'rgba(200, 30, 30, 0.55)'
    : isWarning
    ? 'rgba(201, 106, 10, 0.5)'
    : 'var(--border)';

  const ticketBgColor = expanded
    ? 'rgba(217, 83, 30, 0.1)'
    : isUrgent
    ? 'rgba(200, 30, 30, 0.06)'
    : isWarning
    ? 'rgba(201, 106, 10, 0.06)'
    : 'var(--surface)';

  return (
    <div
      ref={cardRef}
      className="fade-in"
      style={{
        position: 'relative',
        zIndex: expanded ? 40 : 1
      }}
    >
      {/* Hàng mã đơn KDS gọn gàng 1 dòng kèm cảnh báo chờ lâu + nút xử lý nhanh 1 chạm */}
      <div
        style={{
          width: '100%',
          padding: '0.45rem 0.52rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          backgroundColor: ticketBgColor,
          border: `1.5px solid ${ticketBorderColor}`,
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
            padding: '0.18rem 0.12rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.3rem',
            textAlign: 'left',
            cursor: 'pointer',
            backgroundColor: 'transparent',
            border: 'none'
          }}
        >
          <strong
            style={{
              color: isUrgent ? 'var(--status-cancelled)' : 'var(--primary)',
              fontSize: '0.84rem',
              fontWeight: '800',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {order.id}
          </strong>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.26rem', flexShrink: 0 }}>
            {(isUrgent || isWarning) && (
              <span
                title={`Đơn đã chờ ${elapsedMinutes} phút`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontSize: '0.68rem',
                  fontWeight: '800',
                  padding: '1px 5px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: isUrgent ? 'rgba(200, 30, 30, 0.14)' : 'rgba(201, 106, 10, 0.15)',
                  color: isUrgent ? 'var(--status-cancelled)' : 'var(--status-pending)',
                  whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                <AlertTriangle size={10} /> {elapsedMinutes}p
              </span>
            )}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '2px',
                fontSize: '0.72rem',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                fontVariantNumeric: 'tabular-nums'
              }}
            >
              <Clock size={11} /> {createdTime}
            </span>
            {expanded ? (
              <ChevronUp size={14} color="var(--accent)" />
            ) : (
              <ChevronDown size={14} color="var(--primary)" />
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
              gap: '0.22rem',
              padding: '0.32rem 0.55rem',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: quickAction.bgColor,
              color: 'var(--white)',
              fontSize: '0.73rem',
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

      {/* Dropdown nổi gọn 100% bên trong khung cột */}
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
            padding: '0.75rem 0.8rem',
            borderRadius: 'var(--radius-md)',
            border: '1.5px solid var(--accent)',
            backgroundColor: 'var(--white)',
            boxShadow: '0 14px 32px rgba(13, 51, 46, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.48rem',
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
              paddingBottom: '0.38rem',
              borderBottom: '1px dashed var(--border-strong)',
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
                    backgroundColor: 'rgba(3, 105, 161, 0.12)',
                    color: 'var(--status-preparing)',
                    padding: '1px 7px',
                    borderRadius: 'var(--radius-full)'
                  }}
                >
                  Mang về
                </span>
              ) : order.tableNumber ? (
                <span
                  style={{
                    fontSize: '0.7rem',
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    padding: '1px 7px',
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

          {/* Danh sách từng món */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.32rem',
              maxHeight: '100px',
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
                <span style={{ color: 'var(--text-muted)', fontWeight: '600', whiteSpace: 'nowrap', fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' }}>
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
                backgroundColor: 'rgba(201, 106, 10, 0.1)',
                padding: '0.35rem 0.55rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '600'
              }}
            >
              <FileText size={12} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{order.note}</span>
            </div>
          )}

          {/* Tổng tiền */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '0.38rem',
              borderTop: '1px dashed var(--border-strong)'
            }}
          >
            <span style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '0.8rem' }}>
              Tổng ({totalItemCount} món)
            </span>
            <strong style={{ color: 'var(--accent)', fontSize: '0.94rem', fontVariantNumeric: 'tabular-nums' }}>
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
                padding: '0.32rem 0.55rem',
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
