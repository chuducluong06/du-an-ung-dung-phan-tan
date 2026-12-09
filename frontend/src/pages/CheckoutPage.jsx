import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, AlertCircle, Clock } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { createOrder } from '../services/orderService';
import { isWithinWorkingHours, getWorkingHoursText } from '../utils/kitchenHours';
import CheckoutForm from '../components/checkout/CheckoutForm';
import OrderSummary from '../components/checkout/OrderSummary';
import Button from '../components/Button';

export default function CheckoutPage() {
  const { cartItems, totalItems, totalPrice, clearCart } = useCart();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isOpen, setIsOpen] = useState(() => isWithinWorkingHours());
  const idempotencyKeyRef = useRef(
    `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  // Theo dõi mốc giờ đóng/mở cửa mỗi 10 giây
  useEffect(() => {
    const timer = setInterval(() => {
      setIsOpen(isWithinWorkingHours());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleCheckoutSubmit = async (formData) => {
    if (!isWithinWorkingHours()) {
      setIsOpen(false);
      setSubmitError(
        `Đã qua giờ làm việc (${getWorkingHoursText()}). Bếp không nhận thêm đơn mới.`
      );
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);

    try {
      const createdOrder = await createOrder({
        customer: formData.customer,
        items: cartItems,
        note: formData.note,
        diningType: formData.diningType,
        tableNumber: formData.tableNumber,
        paymentMethod: formData.paymentMethod,
        idempotencyKey: idempotencyKeyRef.current
      });

      clearCart();
      idempotencyKeyRef.current = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      navigate(`/tracking/${createdOrder.id}`, {
        state: { justCreated: true }
      });
    } catch (err) {
      setSubmitError(err?.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.');
      setIsSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="fade-in" style={{ padding: '2rem 0', textAlign: 'center' }}>
        <div
          style={{
            backgroundColor: 'var(--white)',
            padding: '3.5rem 2rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            maxWidth: '620px',
            margin: '0 auto',
            border: '1px dashed var(--border)'
          }}
        >
          <div
            style={{
              width: '70px',
              height: '70px',
              backgroundColor: 'rgba(1, 50, 48, 0.08)',
              color: 'var(--primary)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}
          >
            <ShoppingBag size={34} />
          </div>
          <h2 style={{ color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1.65rem', fontWeight: '800' }}>
            Chưa có món ăn nào để đặt
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.75rem', lineHeight: '1.6' }}>
            Giỏ hàng hiện đang trống. Hãy chọn món ăn từ thực đơn trước khi tiến hành đặt món nhé!
          </p>
          <Link to="/menu">
            <Button variant="accent" size="lg" icon={<ArrowLeft size={18} />}>
              Quay lại thực đơn
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          to="/cart"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
            fontWeight: '600',
            marginBottom: '0.75rem'
          }}
        >
          <ArrowLeft size={16} /> Quay lại giỏ hàng
        </Link>
        <h1
          style={{
            color: 'var(--primary)',
            fontSize: '2rem',
            fontWeight: '800',
            marginBottom: '0.35rem'
          }}
        >
          🧾 Xác Nhận Đặt Món
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Kiểm tra lại danh sách món ăn và nhập thông tin của bạn để gửi đơn xuống bếp
        </p>
      </div>

      {/* Thông báo ngừng nhận đơn mới khi đã qua giờ làm việc */}
      {!isOpen && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'rgba(217, 119, 6, 0.1)',
            border: '1.5px solid var(--status-pending)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.7rem',
            color: 'var(--primary)'
          }}
        >
          <Clock size={20} color="var(--status-pending)" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{ fontWeight: '800', color: 'var(--status-pending)', marginBottom: '2px' }}>
              Đã qua giờ nhận đơn ({getWorkingHoursText()})
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Bếp hiện tạm ngưng nhận đơn mới và chỉ hoàn tất các món đã đặt trước đó. Giỏ hàng của bạn vẫn được lưu lại cho ngày làm việc tiếp theo.
            </div>
          </div>
        </div>
      )}

      {submitError && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            border: '1.5px solid var(--status-cancelled)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            color: 'var(--status-cancelled)',
            fontWeight: '600'
          }}
        >
          <AlertCircle size={20} />
          <span>{submitError}</span>
        </div>
      )}

      <div className="cart-grid">
        <div style={{ minWidth: 0 }}>
          <CheckoutForm
            onSubmit={handleCheckoutSubmit}
            totalPrice={totalPrice}
            isSubmitting={isSubmitting}
            disabled={!isOpen}
          />
        </div>

        <div>
          <OrderSummary
            items={cartItems}
            totalItems={totalItems}
            totalPrice={totalPrice}
          />
        </div>
      </div>
    </div>
  );
}
