import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Đã xảy ra lỗi khi tải dữ liệu',
  message = 'Vui lòng thử lại sau giây lát.',
  onRetry
}) {
  return (
    <div
      className="fade-in"
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        padding: '2.5rem 1.5rem',
        textAlign: 'center',
        border: '1px solid rgba(220, 38, 38, 0.25)',
        boxShadow: 'var(--shadow-sm)',
        margin: '1.5rem 0'
      }}
    >
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'rgba(220, 38, 38, 0.1)',
          color: 'var(--status-cancelled)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 1rem'
        }}
      >
        <AlertTriangle size={28} />
      </div>
      <h3 style={{ color: 'var(--primary)', fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.5rem' }}>
        {title}
      </h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '460px', margin: '0 auto 1.25rem' }}>
        {message}
      </p>
      {onRetry && (
        <Button variant="accent" size="md" onClick={onRetry} icon={<RotateCcw size={16} />}>
          Thử lại
        </Button>
      )}
    </div>
  );
}
