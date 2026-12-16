import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, Copy, Check, Plus } from 'lucide-react';
import Button from '../Button';

const DEFAULT_TABLES = [
  'Bàn 01',
  'Bàn 02',
  'Bàn 03',
  'Bàn 04',
  'Bàn 05',
  'Bàn 06',
  'Bàn 07',
  'Bàn 08',
  'Bàn 09',
  'Bàn 10'
];

export default function TableQrModal({ isOpen, onClose }) {
  const [tables, setTables] = useState(DEFAULT_TABLES);
  const [customTable, setCustomTable] = useState('');
  const [copiedTable, setCopiedTable] = useState('');

  if (!isOpen) return null;

  const baseOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3080';

  const buildTableUrl = (tableName) =>
    `${baseOrigin}/menu?table=${encodeURIComponent(tableName)}`;

  const buildQrImageUrl = (tableName) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=${encodeURIComponent(
      buildTableUrl(tableName)
    )}`;

  const handleAddTable = (e) => {
    e.preventDefault();
    const cleaned = customTable.trim();
    if (!cleaned) return;
    if (!tables.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTables((prev) => [...prev, cleaned]);
    }
    setCustomTable('');
  };

  const handleCopyLink = async (tableName) => {
    try {
      await navigator.clipboard?.writeText(buildTableUrl(tableName));
      setCopiedTable(tableName);
      setTimeout(() => setCopiedTable(''), 2000);
    } catch {
      // Bỏ qua lỗi clipboard
    }
  };

  return createPortal(
    <div
      className="kitchen-ticket-print-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(1, 50, 48, 0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1060
      }}
    >
      <div
        className="fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border)'
        }}
      >
        {/* Header */}
        <div
          className="no-print"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--white)',
            padding: '1.1rem 1.4rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <img
              src="/logo-bep-tay-bac.png"
              alt="Logo Bếp Tây Bắc"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1.5px solid rgba(182, 131, 58, 0.7)',
                flexShrink: 0
              }}
            />
            <div>
              <h2 style={{ fontSize: '1.12rem', fontWeight: '800', lineHeight: '1.2' }}>
                Mã QR Gọi Món Từng Bàn
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#b5c9c7' }}>
                Khách quét mã QR tại bàn sẽ tự động điền sẵn số bàn lúc thanh toán
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Button
              variant="accent"
              size="sm"
              icon={<Printer size={15} />}
              onClick={() => window.print()}
            >
              In tất cả QR
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              style={{
                color: 'var(--white)',
                padding: '0.35rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'rgba(255, 255, 255, 0.1)'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Thêm bàn tùy chỉnh */}
        <form
          className="no-print"
          onSubmit={handleAddTable}
          style={{
            padding: '0.85rem 1.4rem',
            backgroundColor: 'var(--background)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap',
            alignItems: 'center'
          }}
        >
          <input
            type="text"
            value={customTable}
            onChange={(e) => setCustomTable(e.target.value)}
            placeholder="Thêm bàn / phòng mới (VD: Phòng VIP 1, Bàn 12)..."
            style={{
              flex: '1 1 240px',
              padding: '0.48rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1.5px solid var(--border)',
              backgroundColor: 'var(--white)',
              fontSize: '0.86rem'
            }}
          />
          <Button type="submit" variant="primary" size="sm" icon={<Plus size={14} />}>
            Thêm mã QR
          </Button>
        </form>

        {/* Lưới thẻ QR bàn (in được trực tiếp) */}
        <div
          style={{
            padding: '1.25rem 1.4rem',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
            gap: '1rem'
          }}
        >
          {tables.map((tableName) => (
            <div
              key={tableName}
              style={{
                backgroundColor: 'var(--white)',
                border: '1.5px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '0.9rem 0.75rem',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.45rem',
                breakInside: 'avoid'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}>
                <img
                  src="/logo-bep-tay-bac.png"
                  alt="Logo Bếp Tây Bắc"
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1.5px solid rgba(182, 131, 58, 0.7)',
                    flexShrink: 0
                  }}
                />
                <span style={{ fontSize: '0.74rem', fontWeight: '800', color: 'var(--accent)', letterSpacing: '0.6px' }}>
                  BẾP TÂY BẮC
                </span>
              </div>
              <div style={{ fontSize: '1.08rem', fontWeight: '900', color: 'var(--primary)' }}>
                {tableName}
              </div>
              <img
                src={buildQrImageUrl(tableName)}
                alt={`Mã QR ${tableName}`}
                style={{
                  width: '140px',
                  height: '140px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  padding: '4px',
                  backgroundColor: 'var(--white)'
                }}
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Quét mã để gọi món ngay tại bàn
              </div>
              <button
                type="button"
                className="no-print"
                onClick={() => handleCopyLink(tableName)}
                style={{
                  marginTop: '0.15rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  color: copiedTable === tableName ? 'var(--status-ready)' : 'var(--primary)',
                  backgroundColor: 'var(--background)',
                  border: '1px solid var(--border)',
                  padding: '0.25rem 0.65rem',
                  borderRadius: 'var(--radius-full)'
                }}
              >
                {copiedTable === tableName ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedTable === tableName ? 'Đã chép link' : 'Chép link bàn'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
