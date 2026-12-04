import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

export default function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const dateText = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  const hour = now.getHours();
  const isKitchenOpen = hour >= 8 && hour < 22;
  const statusText = isKitchenOpen
    ? 'Bếp đang mở cửa (08:00 – 22:00)'
    : hour < 8
    ? 'Chưa đến giờ đặt món (08:00 – 22:00)'
    : 'Đã hết giờ đặt món (08:00 – 22:00)';

  return (
    <div className="live-clock">
      {/* Dòng nhãn nhỏ */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          fontSize: '0.9rem',
          fontWeight: '700',
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '1px'
        }}
      >
        <Clock size={16} color="var(--accent)" />
        <span>Giờ phục vụ hiện tại</span>
      </div>

      {/* Đồng hồ lớn Giờ : Phút : Giây cân đối khung hình */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: '0.25rem',
          fontVariantNumeric: 'tabular-nums',
          fontWeight: '900',
          lineHeight: '1',
          color: 'var(--primary)',
          fontSize: 'clamp(2.85rem, 5vw, 4.25rem)',
          letterSpacing: '1.5px'
        }}
      >
        <span>{hours}</span>
        <span style={{ color: 'var(--text-muted)', opacity: 0.55 }}>:</span>
        <span>{minutes}</span>
        <span style={{ color: 'var(--text-muted)', opacity: 0.55 }}>:</span>
        <span style={{ color: 'var(--accent)' }}>{seconds}</span>
      </div>

      {/* Ngày tháng & trạng thái mở cửa */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          justifyContent: 'flex-end',
          marginTop: '0.15rem'
        }}
      >
        <span
          style={{
            fontSize: '0.95rem',
            color: 'var(--text-muted)',
            fontWeight: '600',
            textTransform: 'capitalize'
          }}
        >
          {dateText}
        </span>
        <span style={{ color: 'var(--border)' }}>•</span>
        <span
          style={{
            fontSize: '0.9rem',
            fontWeight: '700',
            color: isKitchenOpen ? 'var(--status-ready)' : 'var(--accent)'
          }}
        >
          ● {statusText}
        </span>
      </div>
    </div>
  );
}
