import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, MapPin, Clock, Phone, ExternalLink } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      style={{
        backgroundColor: 'var(--primary)',
        color: 'var(--white)',
        paddingTop: '2.5rem',
        paddingBottom: '1.5rem',
        marginTop: 'auto',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)'
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '2rem',
            marginBottom: '2rem'
          }}
        >
          {/* Cột 1: Thương hiệu */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <div
                style={{
                  backgroundColor: 'var(--accent)',
                  padding: '5px',
                  borderRadius: '6px'
                }}
              >
                <UtensilsCrossed size={18} color="var(--white)" />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800' }}>BẾP TÂY BẮC</h3>
            </div>
            <p style={{ color: '#b5c9c7', fontSize: '0.9rem', lineHeight: '1.6' }}>
              Mang trọn hương vị đặc sản núi rừng Tây Bắc thơm lừng mắc khén, hạt dổi đến từng bàn ăn — đặt món trực tuyến và theo dõi tiến độ ngay tại bếp.
            </p>
          </div>

          {/* Cột 2: Khám phá nhanh */}
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.75rem', color: 'var(--accent)' }}>
              Khám phá
            </h4>
            <ul style={{ listStyle: 'none', color: '#b5c9c7', fontSize: '0.9rem', lineHeight: '2' }}>
              <li><Link to="/" style={{ color: '#b5c9c7' }}>Trang chủ</Link></li>
              <li><Link to="/menu" style={{ color: '#b5c9c7' }}>Thực đơn hôm nay</Link></li>
              <li><Link to="/cart" style={{ color: '#b5c9c7' }}>Giỏ hàng của bạn</Link></li>
              <li><Link to="/tracking" style={{ color: '#b5c9c7' }}>Tra cứu đơn hàng</Link></li>
            </ul>
          </div>

          {/* Cột 3: Giờ mở cửa & Liên hệ */}
          <div>
            <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.75rem', color: 'var(--accent)' }}>
              Thông tin nhà hàng
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', color: '#b5c9c7', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={15} color="var(--accent)" />
                <span>Mở cửa: 08:00 – 22:00 (Thứ 2 – Chủ Nhật)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={15} color="var(--accent)" />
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
                  gap: '0.5rem',
                  color: '#b5c9c7',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px'
                }}
              >
                <MapPin size={15} color="var(--accent)" />
                <span>Thu Lũm, Lai Châu, Việt Nam</span>
                <ExternalLink size={12} color="var(--accent)" />
              </a>
            </div>
          </div>
        </div>

        {/* Dòng bản quyền */}
        <div
          style={{
            paddingTop: '1.25rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            textAlign: 'center',
            fontSize: '0.85rem',
            color: '#8faea9'
          }}
        >
          © 2026 BẾP TÂY BẮC • Phát triển bởi Chu Đức Lương.
        </div>
      </div>
    </footer>
  );
}
