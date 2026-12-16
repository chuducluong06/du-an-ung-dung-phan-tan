import React, { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { ShoppingBag, ChefHat, Search, Menu as MenuIcon, X } from 'lucide-react';

export default function Navbar({ cartCount = 0 }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getLinkStyle = ({ isActive }) => ({
    color: isActive ? '#FF8A47' : 'var(--white)',
    fontWeight: isActive ? '700' : '500',
    fontSize: '0.95rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
    textDecoration: 'none',
    borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent'
  });

  return (
    <header
      style={{
        background: 'linear-gradient(180deg, #0D332E 0%, #092723 100%)',
        color: 'var(--white)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 6px 22px rgba(7, 34, 30, 0.22)'
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 'var(--navbar-height)'
        }}
      >
        {/* Brand Logo */}
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.7rem',
            color: 'var(--white)',
            textDecoration: 'none'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              overflow: 'hidden',
              flexShrink: 0,
              border: '1.5px solid rgba(182, 131, 58, 0.7)',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.3)',
              backgroundColor: '#0D332E'
            }}
          >
            <img
              src="/logo-bep-tay-bac.png"
              alt="Logo Bếp Tây Bắc"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block'
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
            <span
              className="font-display"
              style={{
                fontSize: '1.3rem',
                fontWeight: '800',
                letterSpacing: '0.03em'
              }}
            >
              BẾP <span style={{ color: '#F59A5B' }}>TÂY BẮC</span>
            </span>
            <span
              style={{
                fontSize: '0.66rem',
                fontWeight: '600',
                letterSpacing: '0.16em',
                color: '#C9B799',
                textTransform: 'uppercase',
                marginTop: '2px'
              }}
            >
              Thu Lũm • Lai Châu
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links (nguyên bản gọn gàng như trước) */}
        <nav className="desktop-nav" aria-label="Điều hướng chính">
          <NavLink to="/" end className="nav-item-subtle" style={getLinkStyle}>
            Trang chủ
          </NavLink>
          <NavLink to="/menu" className="nav-item-subtle" style={getLinkStyle}>
            Thực đơn
          </NavLink>
          <NavLink to="/tracking" className="nav-item-subtle" style={getLinkStyle}>
            <Search size={16} />
            Tra cứu đơn
          </NavLink>

          {/* Cart with badge */}
          <NavLink
            to="/cart"
            className="nav-item-subtle"
            style={({ isActive }) => ({
              ...getLinkStyle({ isActive }),
              position: 'relative',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-full)'
            })}
          >
            <ShoppingBag size={18} />
            <span>Giỏ hàng</span>
            {cartCount > 0 && (
              <span
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  padding: '2px 7px',
                  borderRadius: 'var(--radius-full)',
                  marginLeft: '4px'
                }}
              >
                {cartCount}
              </span>
            )}
          </NavLink>

          {/* Kitchen Dashboard Link */}
          <NavLink
            to="/kitchen"
            className="nav-item-subtle"
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: isActive ? 'var(--accent)' : 'var(--primary-light)',
              color: 'var(--white)',
              padding: '0.5rem 1rem',
              borderRadius: 'var(--radius-full)',
              fontWeight: '600',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              transition: 'background 0.2s ease, transform 0.18s ease'
            })}
          >
            <ChefHat size={18} />
            <span>Màn hình Bếp</span>
          </NavLink>
        </nav>

        {/* Mobile menu toggle + quick cart icon */}
        <div className="mobile-toggle" style={{ gap: '0.65rem' }}>
          <Link
            to="/cart"
            aria-label="Giỏ hàng"
            style={{
              position: 'relative',
              color: 'var(--white)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 253, 249, 0.08)'
            }}
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '0px',
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  fontSize: '0.68rem',
                  fontWeight: '800',
                  padding: '1px 5px',
                  borderRadius: 'var(--radius-full)',
                  lineHeight: '1.2'
                }}
              >
                {cartCount}
              </span>
            )}
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              color: 'var(--white)',
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: 'rgba(255, 253, 249, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            aria-label="Mở danh mục điều hướng"
          >
            {mobileMenuOpen ? <X size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      {/* Viền thổ cẩm Tây Bắc tinh tế dưới thanh điều hướng */}
      <div className="brocade-strip" aria-hidden="true" />

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="mobile-dropdown fade-in">
          <NavLink to="/" end onClick={() => setMobileMenuOpen(false)} style={getLinkStyle}>
            Trang chủ
          </NavLink>
          <NavLink to="/menu" onClick={() => setMobileMenuOpen(false)} style={getLinkStyle}>
            Thực đơn
          </NavLink>
          <NavLink to="/tracking" onClick={() => setMobileMenuOpen(false)} style={getLinkStyle}>
            Tra cứu đơn
          </NavLink>
          <NavLink to="/cart" onClick={() => setMobileMenuOpen(false)} style={getLinkStyle}>
            Giỏ hàng ({cartCount})
          </NavLink>
          <NavLink to="/kitchen" onClick={() => setMobileMenuOpen(false)} style={getLinkStyle}>
            Màn hình Bếp
          </NavLink>
        </div>
      )}
    </header>
  );
}
