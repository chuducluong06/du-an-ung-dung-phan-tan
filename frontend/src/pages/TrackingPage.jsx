import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Utensils,
  Flame,
  XCircle,
  User,
  Phone,
  FileText,
  Receipt,
  RotateCcw
} from 'lucide-react';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import StatusBadge, { STATUS_META } from '../components/kitchen/StatusBadge';
import { getOrder, getOrders, ORDERS_STORAGE_KEY } from '../services/orderService';
import { USE_MOCK } from '../services/api';
import { subscribeOrderUpdates } from '../services/websocket';
import { estimateOrderEta } from '../utils/prepTimeUtils';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../data/menuData';

const PROGRESS_STEPS = [
  {
    key: 'Pending',
    title: 'Đang chờ xử lý',
    subtitle: 'Bếp đã nhận thông báo đơn mới',
    Icon: Clock
  },
  {
    key: 'Preparing',
    title: 'Đang chế biến',
    subtitle: 'Đầu bếp đang nấu món của bạn',
    Icon: Flame
  },
  {
    key: 'Ready',
    title: 'Đã hoàn thành',
    subtitle: 'Món đã xong, sẵn sàng thưởng thức',
    Icon: CheckCircle2
  }
];

function OrderProgressBar({ status }) {
  if (status === 'Cancelled') {
    return (
      <div
        style={{
          backgroundColor: 'rgba(220, 38, 38, 0.08)',
          border: '1.5px solid var(--status-cancelled)',
          borderRadius: 'var(--radius-md)',
          padding: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          marginBottom: '1.5rem'
        }}
      >
        <XCircle size={28} color="var(--status-cancelled)" style={{ flexShrink: 0 }} />
        <div>
          <div style={{ fontWeight: '800', color: 'var(--status-cancelled)', fontSize: '1.05rem' }}>
            Đơn hàng đã bị hủy
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Đơn này không còn trong quy trình chế biến của bếp. Bạn có thể tạo đơn hàng mới bất cứ lúc nào.
          </div>
        </div>
      </div>
    );
  }

  const currentIndex = PROGRESS_STEPS.findIndex((step) => step.key === status);
  const activeStepIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div
      style={{
        backgroundColor: 'var(--background)',
        borderRadius: 'var(--radius-md)',
        padding: '1.5rem 1.25rem',
        marginBottom: '1.5rem',
        border: '1px solid var(--border)'
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '0.75rem',
          position: 'relative'
        }}
      >
        {PROGRESS_STEPS.map((step, index) => {
          const isCompleted = index < activeStepIndex;
          const isCurrent = index === activeStepIndex;
          const isReached = index <= activeStepIndex;
          const StepIcon = step.Icon;

          return (
            <div
              key={step.key}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                position: 'relative',
                zIndex: 1
              }}
            >
              {/* Thanh nối giữa các bước */}
              {index < PROGRESS_STEPS.length - 1 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '21px',
                    left: '50%',
                    width: '100%',
                    height: '4px',
                    backgroundColor: isCompleted ? 'var(--accent)' : 'var(--border)',
                    zIndex: -1,
                    transition: 'background-color 0.3s ease'
                  }}
                />
              )}

              {/* Vòng tròn trạng thái */}
              <div
                className={isCurrent ? 'pulse-ring' : ''}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: isCurrent
                    ? 'var(--accent)'
                    : isCompleted
                    ? 'var(--primary)'
                    : 'var(--white)',
                  color: isReached ? 'var(--white)' : 'var(--text-muted)',
                  border: isReached ? 'none' : '2px solid var(--border-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.7rem',
                  boxShadow: isCurrent ? '0 0 0 6px rgba(217, 83, 30, 0.18)' : 'var(--shadow-sm)',
                  transition: 'all 0.3s ease'
                }}
              >
                <StepIcon size={21} />
              </div>

              <div
                style={{
                  fontWeight: isCurrent ? '800' : '700',
                  fontSize: '0.9rem',
                  color: isCurrent
                    ? 'var(--accent)'
                    : isReached
                    ? 'var(--primary)'
                    : 'var(--text-muted)',
                  marginBottom: '2px'
                }}
              >
                {step.title}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '160px' }}>
                {step.subtitle}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function TrackingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { addToCart } = useCart();
  const justCreated = Boolean(location.state?.justCreated);

  const handleReorder = (targetOrder) => {
    if (!targetOrder?.items?.length) return;
    targetOrder.items.forEach((item) => {
      addToCart(item, item.quantity || 1);
    });
    navigate('/cart');
  };

  const [searchId, setSearchId] = useState(id || '');
  const [order, setOrder] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const loadTrackingData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const allOrders = await getOrders();
      setRecentOrders(allOrders);

      if (id) {
        setSearchId(id);
        const found = await getOrder(id);
        setOrder(found);
        setNotFound(!found);
      } else {
        setOrder(null);
        setNotFound(false);
      }
    } catch (err) {
      setError(err?.message || 'Không thể tải thông tin đơn hàng.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTrackingData();
  }, [loadTrackingData]);

  // Tự động cập nhật nếu tab Màn hình Bếp thay đổi trạng thái trong localStorage
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === ORDERS_STORAGE_KEY) {
        loadTrackingData();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadTrackingData]);

  // Đăng ký WebSocket realtime từ NotificationService khi chạy Backend thật
  useEffect(() => {
    if (USE_MOCK || !id) return undefined;
    const normalizedId = String(id).trim().toUpperCase();

    const refreshOrderSilently = async () => {
      try {
        const [allOrders, found] = await Promise.all([getOrders(), getOrder(normalizedId)]);
        setRecentOrders(allOrders);
        if (found) {
          setOrder(found);
          setNotFound(false);
        }
      } catch {
        // Bỏ qua lỗi cập nhật nền
      }
    };

    return subscribeOrderUpdates(normalizedId, (payload) => {
      const eventOrderId = String(payload?.order_id || '').trim().toUpperCase();
      if (payload?.event === 'OrderStatusChanged' && eventOrderId === normalizedId) {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                status: payload.status || prev.status,
                updatedAt: payload.occurred_at || prev.updatedAt
              }
            : prev
        );
        refreshOrderSilently();
      }
    });
  }, [id]);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleaned = searchId.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/tracking/${encodeURIComponent(cleaned)}`);
  };

  const currentStatusMeta = order ? STATUS_META[order.status] || STATUS_META.Pending : null;

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0', maxWidth: '820px', margin: '0 auto' }}>
      {/* Khung tìm kiếm mã đơn */}
      <div
        style={{
          background: 'linear-gradient(135deg, #FFFDF9 0%, #FAF3E6 100%)',
          padding: '2.15rem 2rem',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid rgba(182, 131, 58, 0.3)',
          marginBottom: '1.65rem',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: 'var(--accent)',
            fontSize: '0.76rem',
            fontWeight: '700',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            marginBottom: '0.4rem'
          }}
        >
          <Search size={14} /> Cập nhật trực tiếp từ bếp
        </div>
        <h1 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: 'clamp(1.65rem, 3vw, 2.1rem)', fontWeight: '800' }}>
          Tra Cứu & Theo Dõi Đơn Hàng
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.35rem', fontSize: '0.95rem' }}>
          Nhập mã đơn hàng (VD: <strong style={{ color: 'var(--primary)' }}>ORD-0001</strong>) để theo dõi tiến trình chế biến và giờ dự kiến ra món.
        </p>

        <form
          onSubmit={handleSearch}
          style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Nhập mã đơn hàng (VD: ORD-0001)"
            style={{
              padding: '0.7rem 1rem',
              borderRadius: 'var(--radius-md)',
              border: '1.5px solid var(--border)',
              outline: 'none',
              width: '100%',
              maxWidth: '320px'
            }}
          />
          <Button type="submit" variant="accent" icon={<Search size={17} />}>
            Tra cứu
          </Button>
        </form>
      </div>

      {/* Trạng thái Loading & Error */}
      {loading && <Loading text="Đang tra cứu thông tin đơn hàng..." />}
      {!loading && error && (
        <ErrorState
          title="Không thể tra cứu đơn hàng"
          message={error}
          onRetry={loadTrackingData}
        />
      )}

      {/* Thông báo vừa đặt thành công */}
      {!loading && !error && justCreated && order && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'rgba(22, 163, 74, 0.08)',
            border: '1.5px solid var(--status-ready)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            color: 'var(--primary)'
          }}
        >
          <CheckCircle2 size={22} color="var(--status-ready)" style={{ flexShrink: 0 }} />
          <div>
            <strong>Đặt món thành công!</strong> Mã đơn của bạn là{' '}
            <strong style={{ color: 'var(--accent)' }}>{order.id}</strong>. Đơn đã được chuyển xuống hàng đợi xử lý của bếp.
          </div>
        </div>
      )}

      {/* Không tìm thấy đơn */}
      {notFound && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'var(--white)',
            padding: '2.75rem 2rem',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
            border: '1px dashed var(--border)',
            marginBottom: '1.5rem'
          }}
        >
          <AlertCircle size={42} color="var(--status-cancelled)" style={{ marginBottom: '0.75rem' }} />
          <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem', fontSize: '1.25rem' }}>
            Không tìm thấy đơn hàng "{id}"
          </h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Mã đơn không tồn tại hoặc chưa được tạo. Vui lòng kiểm tra lại mã đơn hoặc chọn từ danh sách đơn gần đây bên dưới.
          </p>
          <Link to="/menu">
            <Button variant="accent" icon={<Utensils size={16} />}>
              Đặt món mới
            </Button>
          </Link>
        </div>
      )}

      {/* Chi tiết đơn hàng đang theo dõi */}
      {order && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.75rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-md)',
            border: '1px solid var(--border)',
            marginBottom: '1.75rem'
          }}
        >
          {/* Header mã đơn & trạng thái */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '1rem',
              paddingBottom: '1.25rem',
              marginBottom: '1.25rem',
              borderBottom: '1px solid var(--border)'
            }}
          >
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.5px' }}>
                MÃ ĐƠN HÀNG
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: '900', color: 'var(--primary)' }}>
                {order.id}
              </div>
              <div
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  marginTop: '4px'
                }}
              >
                <Clock size={14} /> Đặt lúc: {new Date(order.createdAt).toLocaleString('vi-VN')}
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <StatusBadge status={order.status} size="lg" />
              {currentStatusMeta && (
                <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                  {currentStatusMeta.description}
                </div>
              )}
            </div>
          </div>

          {/* Thanh tiến trình trạng thái */}
          <OrderProgressBar status={order.status} />

          {/* Thời gian dự kiến hoàn thành (ETA) */}
          {(() => {
            const eta = estimateOrderEta(order, recentOrders, nowMs);
            if (!eta || eta.cancelled) return null;
            return (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1.1rem',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  backgroundColor: eta.done
                    ? 'rgba(22, 163, 74, 0.08)'
                    : 'rgba(255, 106, 31, 0.08)',
                  border: `1.5px solid ${
                    eta.done ? 'var(--status-ready)' : 'rgba(255, 106, 31, 0.45)'
                  }`
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: eta.done ? 'var(--status-ready)' : 'var(--accent)',
                    color: 'var(--white)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {eta.done ? <CheckCircle2 size={18} /> : <Clock size={18} />}
                </div>
                <div>
                  <div style={{ fontWeight: '800', fontSize: '0.94rem', color: 'var(--primary)' }}>
                    {eta.headline}
                  </div>
                  {eta.subtext && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {eta.subtext}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Thông tin khách hàng */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.75rem',
              backgroundColor: 'rgba(1, 50, 48, 0.03)',
              padding: '1rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.25rem',
              fontSize: '0.925rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={16} color="var(--accent)" />
              <span><strong>Khách hàng:</strong> {order.customer?.name}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Phone size={16} color="var(--accent)" />
              <span><strong>SĐT:</strong> {order.customer?.phone}</span>
            </div>
            {order.note && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', gridColumn: '1 / -1' }}>
                <FileText size={16} color="var(--accent)" />
                <span><strong>Ghi chú:</strong> {order.note}</span>
              </div>
            )}
          </div>

          {/* Danh sách món */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h3
              style={{
                color: 'var(--primary)',
                fontSize: '1.05rem',
                fontWeight: '800',
                marginBottom: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <Receipt size={18} color="var(--accent)" /> Danh sách món ăn
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {order.items.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '0.65rem',
                    borderBottom: '1px solid rgba(1, 50, 48, 0.08)',
                    fontSize: '0.95rem'
                  }}
                >
                  <div>
                    <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{item.name}</span>
                    <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem', fontSize: '0.875rem' }}>
                      ({formatCurrency(item.price)} × {item.quantity})
                    </span>
                  </div>
                  <strong style={{ color: 'var(--primary)' }}>
                    {formatCurrency(item.price * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          {/* Tổng tiền & nút Đặt lại nhanh */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              paddingTop: '1rem',
              borderTop: '2px dashed var(--border)'
            }}
          >
            <div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                Tổng thanh toán
              </div>
              <span style={{ fontWeight: '900', fontSize: '1.45rem', color: 'var(--accent)' }}>
                {formatCurrency(order.total)}
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw size={15} />}
              onClick={() => handleReorder(order)}
            >
              Đặt lại đơn này
            </Button>
          </div>
        </div>
      )}

      {/* Danh sách đơn gần đây để bấm xem nhanh */}
      {recentOrders.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--white)',
            padding: '1.5rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border)'
          }}
        >
          <h3 style={{ color: 'var(--primary)', fontSize: '1.1rem', fontWeight: '800', marginBottom: '1rem' }}>
            Đơn hàng gần đây ({recentOrders.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {recentOrders.slice(0, 5).map((item) => (
              <Link
                key={item.id}
                to={`/tracking/${item.id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${order?.id === item.id ? 'var(--accent)' : 'var(--border)'}`,
                  backgroundColor: order?.id === item.id ? 'rgba(255, 106, 31, 0.05)' : 'var(--white)',
                  transition: 'border-color 0.2s ease'
                }}
              >
                <div>
                  <strong style={{ color: 'var(--primary)', marginRight: '0.6rem' }}>{item.id}</strong>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    {item.customer?.name} • {new Date(item.createdAt).toLocaleTimeString('vi-VN')}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <strong style={{ color: 'var(--accent)' }}>{formatCurrency(item.total)}</strong>
                  <StatusBadge status={item.status} size="sm" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
