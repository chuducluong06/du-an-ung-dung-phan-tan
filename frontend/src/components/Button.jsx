import React from 'react';

export default function Button({
  children,
  variant = 'accent',
  size = 'md',
  onClick,
  disabled = false,
  loading = false,
  icon = null,
  type = 'button',
  className = '',
  style = {},
  title
}) {
  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.48rem',
    fontWeight: '700',
    letterSpacing: '0.01em',
    borderRadius: 'var(--radius-md)',
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.58 : 1,
    border: 'none',
    boxShadow: 'var(--shadow-sm)'
  };

  const sizeStyles = {
    sm: { padding: '0.45rem 0.9rem', fontSize: '0.86rem' },
    md: { padding: '0.68rem 1.3rem', fontSize: '0.96rem' },
    lg: { padding: '0.88rem 1.75rem', fontSize: '1.04rem' }
  };

  const variantStyles = {
    accent: {
      backgroundColor: 'var(--accent)',
      color: 'var(--white)',
      boxShadow: '0 4px 14px rgba(217, 83, 30, 0.24)'
    },
    primary: {
      backgroundColor: 'var(--primary)',
      color: 'var(--white)'
    },
    outline: {
      backgroundColor: 'rgba(255, 253, 249, 0.72)',
      color: 'var(--primary)',
      border: '1.5px solid var(--primary)',
      boxShadow: 'none'
    },
    danger: {
      backgroundColor: 'var(--status-cancelled)',
      color: 'var(--white)'
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--primary)',
      boxShadow: 'none'
    }
  };

  const computedStyle = {
    ...baseStyle,
    ...sizeStyles[size],
    ...variantStyles[variant],
    ...style
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      title={title}
      style={computedStyle}
      className={`btn btn-${variant} ${className}`.trim()}
    >
      {loading ? (
        <span
          style={{
            display: 'inline-block',
            width: '16px',
            height: '16px',
            border: '2px solid rgba(255,255,255,0.3)',
            borderTopColor: 'currentColor',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite'
          }}
        />
      ) : (
        icon
      )}
      <span>{children}</span>
    </button>
  );
}
