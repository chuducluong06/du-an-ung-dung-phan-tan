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
  BellRing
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
      {/* 1. Hero Section chuẩn nhà hàng */}
      <section className="hero-section">
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: 'rgba(255, 106, 31, 0.1)',
              color: 'var(--accent)',
              padding: '0.45rem 0.9rem',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.85rem',
              fontWeight: '700',
              marginBottom: '1rem'
            }}
          >
            <Sparkles size={15} /> Đặc sản Tây Bắc • Hương thơm mắc khén & hạt dổi
          </div>

          <h1
            style={{
              color: 'var(--primary)',
              fontSize: 'clamp(1.75rem, 3.6vw, 2.55rem)',
              lineHeight: '1.2',
              fontWeight: '800',
              marginBottom: '1.15rem'
            }}
          >
            Hương vị núi rừng, <span style={{ color: 'var(--accent)' }}>nướng than tức thì</span> từ Bếp Tây Bắc.
          </h1>

          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '1.02rem',
              lineHeight: '1.7',
              marginBottom: '1.65rem'
            }}
          >
            Nổi bật với thịt lợn gác bếp Hà Nhì, gà đen bó xôi, cơm lam ống nứa Thu Lũm, xôi lễ hội Khù Sự Chà và rượu men lá Pu Si Lung đậm đà bản sắc vùng cao Lai Châu.
          </p>

          {/* Thanh tìm kiếm nhanh */}
          <form
            onSubmit={handleQuickSearchSubmit}
            style={{
              display: 'flex',
              gap: '0.5rem',
              marginBottom: '1.65rem',
              maxWidth: '470px'
            }}
          >
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Tìm món Tây Bắc (trâu gác bếp, cơm lam, gà đồi...)"
                style={{
                  width: '100%',
                  padding: '0.72rem 1rem 0.72rem 2.4rem',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  outline: 'none',
                  fontSize: '0.95rem'
                }}
              />
            </div>
            <Button type="submit" variant="accent" size="md">
              Tìm món
            </Button>
          </form>

          {/* Nút hành động */}
          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
            <Link to="/menu">
              <Button variant="accent" size="lg" icon={<Utensils size={19} />}>
                Khám Phá Thực Đơn
              </Button>
            </Link>
            <Link to="/tracking">
              <Button variant="outline" size="lg" icon={<Clock size={19} />}>
                Theo Dõi Đơn Hàng
              </Button>
            </Link>
          </div>

          {/* Điểm nhấn nhanh */}
          <div
            style={{
              display: 'flex',
              gap: '1.75rem',
              flexWrap: 'wrap',
              paddingTop: '1.15rem',
              borderTop: '1px solid var(--border)'
            }}
          >
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.15rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Flame size={17} color="var(--accent)" /> Than củi nhãn
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Nướng chuẩn vị bản</div>
            </div>
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.15rem', color: 'var(--primary)' }}>
                10 – 15 phút
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Phục vụ nóng hổi</div>
            </div>
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.15rem', color: 'var(--primary)' }}>
                100% Tươi
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Nguyên liệu trong ngày</div>
            </div>
          </div>
        </div>

        {/* Khu vực hình ảnh món ăn đặc trưng bên phải */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {/* Ảnh món chính nổi bật */}
          <div
            style={{
              position: 'relative',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              height: '285px',
              boxShadow: 'var(--shadow-lg)',
              backgroundColor: 'var(--primary)'
            }}
          >
            <img
              src="/images/ga-doi-nuong.jpg"
              alt="Gà Đồi Nướng Mắc Khén"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to top, rgba(1, 50, 48, 0.88) 0%, rgba(1, 50, 48, 0.15) 55%, transparent 100%)'
              }}
            />

            {/* Nhãn món bán chạy góc trên */}
            <div
              style={{
                position: 'absolute',
                top: '14px',
                left: '14px',
                backgroundColor: 'var(--white)',
                color: 'var(--primary)',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.8rem',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                boxShadow: 'var(--shadow-md)'
              }}
            >
              <Flame size={14} color="var(--accent)" /> Đặc sản bán chạy nhất
            </div>

            {/* Thông tin món dưới ảnh */}
            <div
              style={{
                position: 'absolute',
                bottom: '16px',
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
                <div style={{ fontSize: '0.78rem', color: '#d7e5e3', marginBottom: '2px' }}>
                  Nướng than hoa thơm lừng hạt mắc khén
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: '800' }}>
                  Gà Đồi Nướng Mắc Khén
                </div>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: '800',
                  fontSize: '0.95rem',
                  whiteSpace: 'nowrap'
                }}
              >
                165.000 ₫
              </div>
            </div>
          </div>

          {/* 2 ảnh món phụ nhỏ gọn bên dưới */}
          <div className="hero-sub-cards">
            <Link
              to="/menu?category=C%C6%A1m%20Lam%20%26%20X%C3%B4i"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: 'var(--background)',
                padding: '0.65rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)'
              }}
            >
              <img
                src="/images/com-lam.jpg"
                alt="Cơm Lam Ống Tre"
                style={{ width: '58px', height: '58px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Cơm Lam Ống Tre
                </div>
                <div style={{ fontWeight: '800', fontSize: '0.85rem', color: 'var(--accent)' }}>40.000 ₫</div>
              </div>
            </Link>

            <Link
              to="/menu?category=%C4%90%E1%BB%93%20U%E1%BB%91ng%20N%C3%BAi%20R%E1%BB%ABng"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: 'var(--background)',
                padding: '0.65rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)'
              }}
            >
              <img
                src="/images/tra-shan-tuyet.jpg"
                alt="Trà Shan Tuyết"
                style={{ width: '58px', height: '58px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Trà Shan Tuyết
                </div>
                <div style={{ fontWeight: '800', fontSize: '0.85rem', color: 'var(--accent)' }}>30.000 ₫</div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Khu vực Món Ăn Bán Chạy */}
      <section style={{ marginBottom: '3.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            marginBottom: '1.75rem',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <div
              style={{
                color: 'var(--accent)',
                fontWeight: '700',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                marginBottom: '4px'
              }}
            >
              <Flame size={18} /> GỢI Ý HÔM NAY
            </div>
            <h2 style={{ color: 'var(--primary)', fontSize: '1.85rem', fontWeight: '800' }}>
              Món Ăn Nổi Bật Được Yêu Thích
            </h2>
          </div>

          <Link
            to="/menu"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--primary)',
              fontWeight: '700',
              fontSize: '0.95rem'
            }}
          >
            Xem toàn bộ thực đơn <ArrowRight size={18} color="var(--accent)" />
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
          marginBottom: '2rem'
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.75rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              backgroundColor: 'rgba(255, 106, 31, 0.1)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
              color: 'var(--accent)'
            }}
          >
            <Utensils size={24} />
          </div>
          <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.2rem' }}>
            Đặt món nhanh chóng
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: '1.6' }}>
            Thực đơn đa dạng từ cơm, phở, bún đến đồ uống giải khát, tìm kiếm dễ dàng và đặt món chỉ trong vài chạm.
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.75rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              backgroundColor: 'rgba(1, 50, 48, 0.1)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
              color: 'var(--primary)'
            }}
          >
            <ChefHat size={24} />
          </div>
          <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.2rem' }}>
            Chế biến nóng hổi tại bếp
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: '1.6' }}>
            Đơn hàng được chuyển thẳng xuống gian bếp ngay lập tức để đầu bếp chế biến theo đúng ghi chú khẩu vị của bạn.
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.75rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              backgroundColor: 'rgba(2, 132, 199, 0.1)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
              color: '#0284c7'
            }}
          >
            <BellRing size={24} />
          </div>
          <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.2rem' }}>
            Cập nhật tiến độ trực tiếp
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: '1.6' }}>
            Theo dõi rõ ràng từng bước từ lúc bếp tiếp nhận, đang nấu cho tới khi món hoàn thành mà không cần tải lại trang.
          </p>
        </div>
      </section>
    </div>
  );
}
