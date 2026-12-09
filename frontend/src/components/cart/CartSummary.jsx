import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2, Clock } from 'lucide-react';
import Button from '../Button';
import { formatCurrency } from '../../data/menuData';
import {
  isWithinWorkingHours,
  getAfterHoursMessage
} from '../../utils/kitchenHours';
import { estimateItemsPrepMinutes } from '../../utils/prepTimeUtils';

export default function CartSummary({
  items = [],
  totalItems = 0,
  totalPrice = 0,
  onClearCart
}) {
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);
  const [hoursAlert, setHoursAlert] = useState('');
  const isOpen = isWithinWorkingHours();
  const prepEta = estimateItemsPrepMinutes(items);

  const handleCheckoutClick = () => {
    if (totalItems <= 0) return;
    if (!isWithinWorkingHours()) {
      setHoursAlert(getAfterHoursMessage());
      return;
    }
    setHoursAlert('');
    navigate('/checkout');
  };

  return (
    <div
      className="sticky-card"
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.15rem 1.25rem',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--border)'
      }}
    >
      <h3
        style={{
          color: 'var(--primary)',
          fontSize: '1.05rem',
          fontWeight: '800',
          marginBottom: '0.75rem',
          paddingBottom: '0.55rem',
          borderBottom: '1px solid var(--border)'
        }}
      >
        Tóm tắt đơn hàng
      </h3>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          marginBottom: '0.85rem',
          fontSize: '0.88rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
          <span>Số lượng món</span>
          <strong style={{ color: 'var(--primary)' }}>{totalItems} món</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
          <span>Phí chế biến</span>
          <strong style={{ color: 'var(--status-ready)' }}>Miễn phí</strong>
        </div>

        {totalItems > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
            <span>Dự kiến hoàn thành</span>
            <strong style={{ color: 'var(--primary)' }}>{prepEta.label}</strong>
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: '0.7rem',
          marginBottom: '0.9rem',
          borderTop: '1.5px dashed var(--border)'
        }}
      >
        <span style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--primary)' }}>
          Tổng thanh toán
        </span>
        <span style={{ fontWeight: '900', fontSize: '1.25rem', color: 'var(--accent)' }}>
          {formatCurrency(totalPrice)}
        </span>
      </div>

      {/* Thông báo hiện ra ngay khi người dùng bấm Thanh toán ngoài giờ làm */}
      {hoursAlert && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'rgba(217, 119, 6, 0.12)',
            border: '1px solid var(--status-pending)',
            color: 'var(--status-pending)',
            borderRadius: 'var(--radius-sm)',
            padding: '0.55rem 0.7rem',
            marginBottom: '0.75rem',
            fontSize: '0.8rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.45rem',
            lineHeight: '1.4'
          }}
        >
          <Clock size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{hoursAlert}</span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <Button
          variant="accent"
          size="md"
          disabled={totalItems <= 0}
          onClick={handleCheckoutClick}
          style={{
            width: '100%',
            fontSize: '0.92rem',
            ...(isOpen
              ? {}
              : {
                  backgroundColor: '#9ca3af',
                  color: 'var(--white)'
                })
          }}
          icon={isOpen ? <ArrowRight size={16} /> : <Clock size={16} />}
        >
          Thanh toán • {formatCurrency(totalPrice)}
        </Button>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/menu" style={{ flex: 1 }}>
            <Button
              variant="outline"
              size="sm"
              style={{ width: '100%', fontSize: '0.82rem' }}
              icon={<ShoppingBag size={14} />}
            >
              Thêm món
            </Button>
          </Link>

          {onClearCart && !confirmClear && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmClear(true)}
              style={{ color: 'var(--status-cancelled)', fontSize: '0.82rem', padding: '0.4rem 0.6rem' }}
              icon={<Trash2 size={14} />}
            >
              Xóa giỏ
            </Button>
          )}
        </div>

        {onClearCart && confirmClear && (
          <div
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.06)',
              border: '1px solid rgba(220, 38, 38, 0.25)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.6rem',
              textAlign: 'center',
              marginTop: '0.15rem'
            }}
          >
            <p style={{ fontSize: '0.8rem', color: 'var(--status-cancelled)', marginBottom: '0.45rem', fontWeight: '600' }}>
              Xóa toàn bộ giỏ hàng?
            </p>
            <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'center' }}>
              <Button
                variant="danger"
                size="sm"
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}
                onClick={() => {
                  onClearCart();
                  setConfirmClear(false);
                }}
              >
                Xóa
              </Button>
              <Button
                variant="outline"
                size="sm"
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}
                onClick={() => setConfirmClear(false)}
              >
                Hủy
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
