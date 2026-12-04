import React from 'react';
import { User, Phone, FileText, AlertCircle } from 'lucide-react';

const QUICK_NOTE_TAGS = [
  'Ít cay',
  'Không hành',
  'Thêm chẩm chéo',
  'Ăn nóng ngay',
  'Tách nước chấm'
];

export default function CustomerForm({
  values,
  errors = {},
  onChange
}) {
  const activeTags = String(values.note || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleToggleQuickTag = (tag) => {
    const exists = activeTags.some(
      (part) => part.toLowerCase() === tag.toLowerCase()
    );
    const nextTags = exists
      ? activeTags.filter((part) => part.toLowerCase() !== tag.toLowerCase())
      : [...activeTags, tag];
    onChange && onChange({ target: { name: 'note', value: nextTags.join(', ') } });
  };
  const inputBaseStyle = (hasError) => ({
    width: '100%',
    padding: '0.58rem 0.85rem',
    borderRadius: 'var(--radius-sm)',
    border: `1.5px solid ${hasError ? 'var(--status-cancelled)' : 'var(--border)'}`,
    backgroundColor: 'var(--white)',
    color: 'var(--text)',
    fontSize: '0.9rem',
    outline: 'none',
    transition: 'border-color 0.2s ease'
  });

  const labelStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
    fontWeight: '700',
    fontSize: '0.84rem',
    color: 'var(--primary)',
    marginBottom: '0.3rem'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* Hàng 1: Họ tên + SĐT xếp 2 cột gọn gàng */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.85rem'
        }}
      >
        {/* Họ và tên */}
        <div>
          <label htmlFor="customer-name" style={labelStyle}>
            <User size={14} color="var(--accent)" />
            <span>Họ và tên <span style={{ color: 'var(--status-cancelled)' }}>*</span></span>
          </label>
          <input
            id="customer-name"
            name="name"
            type="text"
            value={values.name}
            onChange={onChange}
            placeholder="VD: Nguyễn Văn A"
            style={inputBaseStyle(Boolean(errors.name))}
          />
          {errors.name && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                marginTop: '0.3rem',
                color: 'var(--status-cancelled)',
                fontSize: '0.78rem',
                fontWeight: '500'
              }}
            >
              <AlertCircle size={13} />
              <span>{errors.name}</span>
            </div>
          )}
        </div>

        {/* Số điện thoại */}
        <div>
          <label htmlFor="customer-phone" style={labelStyle}>
            <Phone size={14} color="var(--accent)" />
            <span>Số điện thoại <span style={{ color: 'var(--status-cancelled)' }}>*</span></span>
          </label>
          <input
            id="customer-phone"
            name="phone"
            type="tel"
            value={values.phone}
            onChange={onChange}
            placeholder="VD: 0901234567"
            style={inputBaseStyle(Boolean(errors.phone))}
          />
          {errors.phone && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                marginTop: '0.3rem',
                color: 'var(--status-cancelled)',
                fontSize: '0.78rem',
                fontWeight: '500'
              }}
            >
              <AlertCircle size={13} />
              <span>{errors.phone}</span>
            </div>
          )}
        </div>
      </div>

      {/* Hàng 2: Ghi chú gọn 1 dòng */}
      <div>
        <label htmlFor="order-note" style={labelStyle}>
          <FileText size={14} color="var(--accent)" />
          <span>Ghi chú cho bếp (tùy chọn)</span>
        </label>
        <input
          id="order-note"
          name="note"
          type="text"
          value={values.note}
          onChange={onChange}
          placeholder="VD: Ít cay, không hành, thêm chẩm chéo..."
          style={inputBaseStyle(false)}
        />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.35rem',
            marginTop: '0.45rem'
          }}
        >
          {QUICK_NOTE_TAGS.map((tag) => {
            const isSelected = activeTags.some(
              (part) => part.toLowerCase() === tag.toLowerCase()
            );
            return (
              <button
                key={tag}
                type="button"
                onClick={() => handleToggleQuickTag(tag)}
                style={{
                  padding: '0.24rem 0.62rem',
                  borderRadius: 'var(--radius-full)',
                  border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                  backgroundColor: isSelected
                    ? 'rgba(255, 106, 31, 0.12)'
                    : 'var(--background)',
                  color: isSelected ? 'var(--accent)' : 'var(--text-muted)',
                  fontSize: '0.76rem',
                  fontWeight: isSelected ? '700' : '600',
                  cursor: 'pointer',
                  transition: 'all 0.18s ease'
                }}
              >
                {isSelected ? `✓ ${tag}` : `+ ${tag}`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
