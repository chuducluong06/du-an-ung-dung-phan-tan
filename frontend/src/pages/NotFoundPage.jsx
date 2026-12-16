import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Utensils, Home, Search } from 'lucide-react';
import Button from '../components/Button';

export default function NotFoundPage() {
  return (
    <div
      className="fade-in"
      style={{
        minHeight: '62vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 0'
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: '580px',
          background: 'linear-gradient(145deg, #FFFDF9 0%, #FAF3E6 100%)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid rgba(182, 131, 58, 0.35)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            height: '4px',
            background: 'linear-gradient(90deg, var(--primary) 0%, var(--gold) 50%, var(--accent) 100%)'
          }}
        />

        <div style={{ padding: '2.75rem 2rem 2.5rem' }}>
          <div
            style={{
              width: '68px',
              height: '68px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #0D332E 0%, #174942 100%)',
              border: '1.5px solid rgba(182, 131, 58, 0.55)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.25rem',
              boxShadow: 'var(--shadow-md)'
            }}
          >
            <Compass size={32} color="#F59A5B" />
          </div>

          <div
            style={{
              fontSize: '0.78rem',
              fontWeight: '700',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: 'var(--gold)',
              marginBottom: '0.35rem'
            }}
          >
            Lạc lối giữa núi rừng Tây Bắc
          </div>

          <div
            className="font-display"
            style={{
              fontSize: 'clamp(3.6rem, 9vw, 5rem)',
              fontWeight: '800',
              lineHeight: 1,
              color: 'var(--accent)',
              marginBottom: '0.65rem',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            404
          </div>

          <h1
            style={{
              color: 'var(--primary)',
              fontSize: 'clamp(1.35rem, 3vw, 1.75rem)',
              fontWeight: '800',
              marginBottom: '0.75rem'
            }}
          >
            Không tìm thấy trang bạn yêu cầu
          </h1>

          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.96rem',
              lineHeight: 1.65,
              maxWidth: '420px',
              margin: '0 auto 1.85rem'
            }}
          >
            Đường dẫn này có thể đã được đổi tên hoặc không còn tồn tại. Mời bạn quay lại khám phá thực đơn đặc sản nóng hổi từ Bếp Tây Bắc.
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap'
            }}
          >
            <Link to="/menu">
              <Button variant="accent" size="md" icon={<Utensils size={17} />}>
                Khám Phá Thực Đơn
              </Button>
            </Link>
            <Link to="/">
              <Button variant="outline" size="md" icon={<Home size={17} />}>
                Về Trang Chủ
              </Button>
            </Link>
          </div>

          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1.1rem',
              borderTop: '1px dashed var(--border-strong)'
            }}
          >
            <Link
              to="/tracking"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: 'var(--primary)',
                fontSize: '0.88rem',
                fontWeight: '700'
              }}
            >
              <Search size={15} color="var(--accent)" />
              <span>Hoặc tra cứu tiến độ đơn hàng của bạn</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
