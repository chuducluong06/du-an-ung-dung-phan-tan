import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Phone, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      style={{
        background: 'linear-gradient(180deg, #0D332E 0%, #07221E 100%)',
        color: 'var(--white)',
        marginTop: 'auto'
      }}
    >
      {/* Dải họa tiết thổ cẩm viền trên chân trang */}
      <div className="brocade-strip" aria-hidden="true" />

      <div className="container" style={{ paddingTop: '2.75rem', paddingBottom: '1.75rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '2.25rem',
            marginBottom: '2.25rem'
          }}
        >
          {/* Cột 1: Thương hiệu */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.85rem' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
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
              <div>
                <h3 className="font-display" style={{ fontSize: '1.2rem', fontWeight: '800', lineHeight: 1.1 }}>
                  BẾP <span style={{ color: '#F59A5B' }}>TÂY BẮC</span>
                </h3>
                <span style={{ fontSize: '0.68rem', letterSpacing: '0.14em', color: '#C9B799', textTransform: 'uppercase' }}>
                  Thu Lũm • Lai Châu
                </span>
              </div>
            </div>
            <p style={{ color: '#BED0CD', fontSize: '0.9rem', lineHeight: '1.68' }}>
              Mang trọn hương vị đặc sản núi rừng Tây Bắc thơm lừng mắc khén, hạt dổi đến từng bàn ăn — đặt món trực tuyến và theo dõi tiến độ nấu nóng hổi ngay tại bếp.
            </p>
          </div>

          {/* Cột 2: Khám phá nhanh */}
          <div>
            <h4
              style={{
                fontSize: '0.85rem',
                fontWeight: '700',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                marginBottom: '0.85rem',
                color: '#E7BA73'
              }}
            >
              Khám phá
            </h4>
            <ul style={{ listStyle: 'none', color: '#BED0CD', fontSize: '0.9rem', lineHeight: '2.15' }}>
              <li><Link to="/" style={{ color: '#BED0CD' }}>Trang chủ</Link></li>
              <li><Link to="/menu" style={{ color: '#BED0CD' }}>Thực đơn đặc sản hôm nay</Link></li>
              <li><Link to="/cart" style={{ color: '#BED0CD' }}>Giỏ hàng của bạn</Link></li>
              <li><Link to="/tracking" style={{ color: '#BED0CD' }}>Tra cứu tiến độ đơn</Link></li>
            </ul>
          </div>

          {/* Cột 3: Giờ mở cửa & Liên hệ */}
          <div>
            <h4
              style={{
                fontSize: '0.85rem',
                fontWeight: '700',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                marginBottom: '0.85rem',
                color: '#E7BA73'
              }}
            >
              Thông tin nhà hàng
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', color: '#BED0CD', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Clock size={15} color="#F59A5B" />
                <span>Mở cửa: 08:00 – 22:00 (Thứ 2 – Chủ Nhật)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Phone size={15} color="#F59A5B" />
                <span>Hotline đặt món: 1900 6868</span>
              </div>
              <a
                href="https://www.google.com/maps/search/?api=1&query=22.701380,102.460295"
                target="_blank"
                rel="noopener noreferrer"
                title="Xem địa chỉ trên Google Maps"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  color: '#BED0CD',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                  width: 'fit-content'
                }}
              >
                <MapPin size={15} color="#F59A5B" />
                <span>Thu Lũm, Lai Châu, Việt Nam</span>
                <ExternalLink size={12} color="#F59A5B" />
              </a>
            </div>
          </div>
        </div>

        {/* Dòng bản quyền */}
        <div
          style={{
            paddingTop: '1.25rem',
            borderTop: '1px solid rgba(255, 253, 249, 0.1)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
            fontSize: '0.84rem',
            color: '#9AB2AE'
          }}
        >
          <span>© 2026 BẾP TÂY BẮC • Phát triển bởi Chu Đức Lương.</span>
          <span style={{ color: '#C9B799', fontSize: '0.8rem' }}>
            Hương vị núi rừng • Phục vụ nóng hổi tại bàn
          </span>
        </div>
      </div>
    </footer>
  );
}
