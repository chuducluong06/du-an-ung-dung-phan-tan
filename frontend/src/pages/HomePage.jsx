import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Utensils,
  Clock,
  ArrowRight,
  Sparkles,
  Flame,
  Search,
  ChefHat,
  BellRing,
  MapPin,
  Leaf
} from 'lucide-react';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import FoodList from '../components/menu/FoodList';
import { getPopularMenu } from '../services/menuService';

export default function HomePage({ onAddToCart }) {
  const navigate = useNavigate();
  const [quickSearch, setQuickSearch] = useState('');
  const [popularItems, setPopularItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const hourNow = new Date().getHours();
  const isKitchenOpen = hourNow >= 8 && hourNow < 22;

  const fetchPopular = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await getPopularMenu(4);
      setPopularItems(items);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách món ăn nổi bật.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPopular();
  }, [fetchPopular]);

  const handleQuickSearchSubmit = (e) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/menu?search=${encodeURIComponent(quickSearch.trim())}`);
    } else {
      navigate('/menu');
    }
  };

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      {/* 1. Hero Section — Highland Craft Editorial */}
      <section className="hero-section">
        <div>
          {/* Hàng badge địa danh + trạng thái bếp mở cửa */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid rgba(217, 83, 30, 0.25)',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.78rem',
                fontWeight: '700',
                letterSpacing: '0.04em',
                textTransform: 'uppercase'
              }}
            >
              <Sparkles size={14} /> Đặc sản Tây Bắc • Mắc khén & Hạt dổi
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.42rem',
                backgroundColor: isKitchenOpen ? 'rgba(21, 128, 61, 0.1)' : 'rgba(201, 106, 10, 0.12)',
                color: isKitchenOpen ? 'var(--status-ready)' : 'var(--status-pending)',
                padding: '0.4rem 0.78rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.78rem',
                fontWeight: '700'
              }}
            >
              <span
                className="live-dot"
                style={{
                  backgroundColor: isKitchenOpen ? 'var(--status-ready)' : 'var(--status-pending)'
                }}
              />
              {isKitchenOpen ? 'Bếp đang đỏ lửa (08:00–22:00)' : 'Ngoài giờ nhận đơn (08:00–22:00)'}
            </div>
          </div>

          <h1
            style={{
              color: 'var(--primary)',
              fontSize: 'clamp(2rem, 4vw, 2.95rem)',
              lineHeight: '1.14',
              fontWeight: '800',
              marginBottom: '1.15rem'
            }}
          >
            Hương vị núi rừng,{' '}
            <span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>nướng than tức thì</span>{' '}
            từ Bếp Tây Bắc.
          </h1>

          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '1.01rem',
              lineHeight: '1.72',
              marginBottom: '1.6rem',
              maxWidth: '540px'
            }}
          >
            Nổi bật với thịt lợn gác bếp Hà Nhì, gà đen bó xôi, cơm lam ống nứa Thu Lũm, xôi lễ hội Khù Sự Chà và rượu men lá Pu Si Lung đậm đà bản sắc vùng cao Lai Châu.
          </p>

          {/* Thanh tìm kiếm liền mạch dạng pill */}
          <form
            onSubmit={handleQuickSearchSubmit}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              marginBottom: '1.55rem',
              maxWidth: '490px',
              backgroundColor: 'var(--white)',
              border: '1.5px solid var(--border-strong)',
              borderRadius: 'var(--radius-full)',
              padding: '0.32rem 0.35rem 0.32rem 0.95rem',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Search size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Tìm trâu gác bếp, pa pỉnh tộp, cơm lam..."
              aria-label="Tìm nhanh món ăn Tây Bắc"
              style={{
                flex: 1,
                minWidth: 0,
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '0.94rem',
                color: 'var(--text)',
                padding: '0.45rem 0.4rem'
              }}
            />
            <Button
              type="submit"
              variant="accent"
              size="sm"
              style={{ borderRadius: 'var(--radius-full)', padding: '0.58rem 1.15rem' }}
            >
              Tìm món
            </Button>
          </form>

          {/* Nút hành động chính */}
          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '1.85rem' }}>
            <Link to="/menu">
              <Button variant="accent" size="lg" icon={<Utensils size={18} />}>
                Khám Phá Thực Đơn
              </Button>
            </Link>
            <Link to="/tracking">
              <Button variant="outline" size="lg" icon={<Clock size={18} />}>
                Theo Dõi Đơn Hàng
              </Button>
            </Link>
          </div>

          {/* 3 chỉ dấu thủ công dưới Hero */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: '1rem',
              paddingTop: '1.2rem',
              borderTop: '1px dashed var(--border-strong)'
            }}
          >
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.05rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Flame size={16} color="var(--accent)" /> Than củi nhãn
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Nướng chuẩn vị bản
              </div>
            </div>
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.05rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={16} color="var(--gold)" /> 10 – 15 phút
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Dự kiến ra món rõ ràng
              </div>
            </div>
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.05rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Leaf size={16} color="var(--status-ready)" /> 100% Tươi
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Nguyên liệu trong ngày
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Bento Showcase món Signature */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          {/* Ảnh món Signature nổi bật */}
          <Link
            to="/menu?search=G%C3%A0%20%C4%90%E1%BB%93i"
            className="food-card"
            style={{
              position: 'relative',
              display: 'block',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              height: '310px',
              boxShadow: 'var(--shadow-lg)',
              backgroundColor: 'var(--primary)',
              border: '1.5px solid rgba(182, 131, 58, 0.45)'
            }}
          >
            <img
              src="/images/ga-doi-nuong.jpg"
              alt="Gà Đồi Nướng Mắc Khén"
              decoding="async"
              fetchPriority="high"
              className="food-card-img"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(to top, rgba(7, 34, 30, 0.92) 0%, rgba(7, 34, 30, 0.25) 52%, transparent 100%)'
              }}
            />

            {/* Nhãn Signature góc trên */}
            <div
              style={{
                position: 'absolute',
                top: '14px',
                left: '14px',
                right: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <span
                style={{
                  backgroundColor: 'rgba(255, 253, 249, 0.94)',
                  color: 'var(--primary)',
                  padding: '5px 12px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.76rem',
                  fontWeight: '800',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: 'var(--shadow-md)'
                }}
              >
                <Flame size={14} color="var(--accent)" /> Món Signature Bán Chạy
              </span>

              <span
                style={{
                  backgroundColor: 'rgba(7, 34, 30, 0.72)',
                  backdropFilter: 'blur(6px)',
                  color: '#F5EFE2',
                  padding: '5px 10px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.74rem',
                  fontWeight: '600',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  border: '1px solid rgba(182, 131, 58, 0.45)'
                }}
              >
                <MapPin size={12} color="#E7BA73" /> Thu Lũm
              </span>
            </div>

            {/* Thông tin món dưới ảnh */}
            <div
              style={{
                position: 'absolute',
                bottom: '18px',
                left: '18px',
                right: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: '1rem',
                color: 'var(--white)'
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: '#E7BA73', fontWeight: '600', marginBottom: '3px' }}>
                  Nướng than hoa thơm lừng hạt mắc khén
                </div>
                <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: '800', lineHeight: 1.15 }}>
                  Gà Đồi Nướng Mắc Khén
                </div>
              </div>
              <div
                style={{
                  background: 'linear-gradient(135deg, #E2622D 0%, #BA4214 100%)',
                  color: 'var(--white)',
                  padding: '7px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: '800',
                  fontSize: '0.96rem',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 4px 14px rgba(217, 83, 30, 0.4)',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                165.000 ₫
              </div>
            </div>
          </Link>

          {/* 2 ảnh món phụ nhỏ gọn bên dưới */}
          <div className="hero-sub-cards">
            <Link
              to="/menu?category=C%C6%A1m%20Lam%20%26%20X%C3%B4i"
              className="hero-mini-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: 'var(--white)',
                padding: '0.7rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)'
              }}
            >
              <img
                src="/images/com-lam.jpg"
                alt="Cơm Lam Ống Tre"
                loading="lazy"
                decoding="async"
                style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--gold)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Cơm Lam
                </div>
                <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Cơm Lam Ống Tre
                </div>
                <div style={{ fontWeight: '800', fontSize: '0.86rem', color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                  40.000 ₫
                </div>
              </div>
            </Link>

            <Link
              to="/menu?category=%C4%90%E1%BB%93%20U%E1%BB%91ng%20N%C3%BAi%20R%E1%BB%ABng"
              className="hero-mini-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: 'var(--white)',
                padding: '0.7rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)'
              }}
            >
              <img
                src="/images/tra-shan-tuyet.jpg"
                alt="Trà Shan Tuyết"
                loading="lazy"
                decoding="async"
                style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--gold)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Thức Uống
                </div>
                <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Trà Shan Tuyết
                </div>
                <div style={{ fontWeight: '800', fontSize: '0.86rem', color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                  30.000 ₫
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Khu vực Món Ăn Bán Chạy */}
      <section style={{ marginBottom: '3.75rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '1.85rem',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingBottom: '1rem',
            borderBottom: '1px solid var(--border)'
          }}
        >
          <div>
            <div
              style={{
                color: 'var(--accent)',
                fontWeight: '700',
                fontSize: '0.82rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginBottom: '6px'
              }}
            >
              <Flame size={16} /> GỢI Ý TỪ BẾP CỦI HÔM NAY
            </div>
            <h2 style={{ color: 'var(--primary)', fontSize: 'clamp(1.65rem, 3vw, 2.15rem)', fontWeight: '800' }}>
              Món Ăn Nổi Bật Được Yêu Thích
            </h2>
          </div>

          <Link
            to="/menu"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              color: 'var(--primary)',
              backgroundColor: 'var(--white)',
              border: '1px solid var(--border-strong)',
              padding: '0.55rem 1.05rem',
              borderRadius: 'var(--radius-full)',
              fontWeight: '700',
              fontSize: '0.9rem',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            Xem toàn bộ 16 món <ArrowRight size={16} color="var(--accent)" />
          </Link>
        </div>

        {loading ? (
          <Loading text="Đang tải món ăn nổi bật..." />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchPopular} />
        ) : (
          <FoodList items={popularItems} onAddToCart={onAddToCart} />
        )}
      </section>

      {/* 3. 3 Giá trị dịch vụ nhà hàng */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.5rem',
          marginBottom: '2.5rem'
        }}
      >
        <div
          className="feature-card"
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.85rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border)'
          }}
        >
          <div
            style={{
              width: '50px',
              height: '50px',
              backgroundColor: 'var(--accent-soft)',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.1rem',
              color: 'var(--accent)'
            }}
          >
            <Utensils size={24} />
          </div>
          <h3 className="font-display" style={{ color: 'var(--primary)', marginBottom: '0.55rem', fontSize: '1.25rem', fontWeight: '800' }}>
            Đặt món nhanh tại bàn
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.68' }}>
            Thực đơn 16 đặc sản Lai Châu từ thịt gác bếp, gà nướng mắc khén, cơm lam ống nứa đến rượu men lá — quét QR bàn và đặt chỉ trong vài chạm.
          </p>
        </div>

        <div
          className="feature-card"
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.85rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border)'
          }}
        >
          <div
            style={{
              width: '50px',
              height: '50px',
              backgroundColor: 'rgba(13, 51, 46, 0.1)',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.1rem',
              color: 'var(--primary)'
            }}
          >
            <ChefHat size={24} />
          </div>
          <h3 className="font-display" style={{ color: 'var(--primary)', marginBottom: '0.55rem', fontSize: '1.25rem', fontWeight: '800' }}>
            Chế biến nóng hổi tại bếp
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.68' }}>
            Đơn hàng được chuyển thẳng xuống màn hình điều phối bếp ngay lập tức để đầu bếp chế biến theo đúng ghi chú khẩu vị của bạn.
          </p>
        </div>

        <div
          className="feature-card"
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.85rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border)'
          }}
        >
          <div
            style={{
              width: '50px',
              height: '50px',
              backgroundColor: 'rgba(3, 105, 161, 0.1)',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.1rem',
              color: 'var(--status-preparing)'
            }}
          >
            <BellRing size={24} />
          </div>
          <h3 className="font-display" style={{ color: 'var(--primary)', marginBottom: '0.55rem', fontSize: '1.25rem', fontWeight: '800' }}>
            Theo dõi tiến độ trực tiếp
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.68' }}>
            Cập nhật tức thì từng bước từ lúc bếp tiếp nhận, thời gian dự kiến hoàn thành (ETA) cho tới khi món sẵn sàng phục vụ.
          </p>
        </div>
      </section>
    </div>
  );
}
