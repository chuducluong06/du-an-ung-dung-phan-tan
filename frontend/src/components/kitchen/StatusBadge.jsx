import React from 'react';
import { Clock, Flame, CheckCircle2, XCircle } from 'lucide-react';

export const STATUS_META = {
  Pending: {
    label: 'Chờ xử lý',
    description: 'Đơn đang chờ xử lý tại bếp.',
    color: 'var(--status-pending)',
    bg: 'rgba(217, 119, 6, 0.12)',
    Icon: Clock
  },
  Preparing: {
    label: 'Đang chế biến',
    description: 'Đầu bếp đang chế biến món ăn của bạn.',
    color: 'var(--status-preparing)',
    bg: 'rgba(2, 132, 199, 0.12)',
    Icon: Flame
  },
  Ready: {
    label: 'Đã hoàn thành',
    description: 'Đơn đã hoàn thành và sẵn sàng phục vụ!',
    color: 'var(--status-ready)',
    bg: 'rgba(22, 163, 74, 0.12)',
    Icon: CheckCircle2
  },
  Cancelled: {
    label: 'Đã hủy',
    description: 'Đơn hàng đã bị hủy.',
    color: 'var(--status-cancelled)',
    bg: 'rgba(220, 38, 38, 0.12)',
    Icon: XCircle
  }
};

export default function StatusBadge({ status = 'Pending', size = 'md' }) {
  const meta = STATUS_META[status] || STATUS_META.Pending;
  const Icon = meta.Icon;

  const sizeMap = {
    sm: { padding: '0.25rem 0.65rem', fontSize: '0.78rem', iconSize: 13 },
    md: { padding: '0.4rem 0.9rem', fontSize: '0.875rem', iconSize: 15 },
    lg: { padding: '0.5rem 1.1rem', fontSize: '0.95rem', iconSize: 17 }
  };

  const s = sizeMap[size] || sizeMap.md;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        backgroundColor: meta.bg,
        color: meta.color,
        padding: s.padding,
        borderRadius: 'var(--radius-full)',
        fontWeight: '700',
        fontSize: s.fontSize,
        whiteSpace: 'nowrap'
      }}
    >
      <Icon size={s.iconSize} />
      <span>{meta.label}</span>
    </span>
  );
}
