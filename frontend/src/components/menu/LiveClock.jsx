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
    ? 'Đang mở bếp • 08:00 – 22:00'
    : hour < 8
    ? 'Chưa mở cửa • 08:00 – 22:00'
    : 'Hết giờ nhận đơn • 08:00 – 22:00';

  return (
    <div className="live-clock">
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.4rem',
          fontSize: '0.73rem',
          fontWeight: '700',
          color: '#E7BA73',
          textTransform: 'uppercase',
          letterSpacing: '0.12em'
        }}
      >
        <Clock size={14} color="#F59A5B" />
        <span>Giờ bếp trực tiếp</span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'center',
          gap: '0.22rem',
          fontVariantNumeric: 'tabular-nums',
          fontWeight: '800',
          lineHeight: '1.05',
          color: 'var(--white)',
          fontSize: 'clamp(2.2rem, 3.8vw, 3rem)',
          letterSpacing: '1px',
          margin: '0.1rem 0'
        }}
      >
        <span>{hours}</span>
        <span style={{ color: 'rgba(255, 253, 249, 0.4)' }}>:</span>
        <span>{minutes}</span>
        <span style={{ color: 'rgba(255, 253, 249, 0.4)' }}>:</span>
        <span style={{ color: '#F59A5B' }}>{seconds}</span>
      </div>

      <div
        style={{
          fontSize: '0.82rem',
          color: '#BED0CD',
          fontWeight: '500',
          textTransform: 'capitalize'
        }}
      >
        {dateText}
      </div>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
          marginTop: '0.2rem',
          padding: '0.26rem 0.75rem',
          borderRadius: 'var(--radius-full)',
          backgroundColor: isKitchenOpen
            ? 'rgba(52, 211, 153, 0.14)'
            : 'rgba(251, 146, 60, 0.16)',
          border: `1px solid ${
            isKitchenOpen ? 'rgba(52, 211, 153, 0.35)' : 'rgba(251, 146, 60, 0.38)'
          }`,
          fontSize: '0.78rem',
          fontWeight: '700',
          color: isKitchenOpen ? '#6EE7B7' : '#FDBA74'
        }}
      >
        <span
          className="live-dot"
          style={{
            width: '7px',
            height: '7px',
            backgroundColor: isKitchenOpen ? '#34D399' : '#FB923C',
            flexShrink: 0
          }}
        />
        <span>{statusText}</span>
      </div>
    </div>
  );
}
