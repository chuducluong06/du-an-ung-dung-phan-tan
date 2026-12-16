import React from 'react';
import { createPortal } from 'react-dom';
import { X, Clock, User, Phone, FileText, Receipt, Printer } from 'lucide-react';
import StatusBadge from './StatusBadge';
import Button from '../Button';
import { formatCurrency } from '../../data/menuData';

export default function OrderDetail({ order, onClose, actions = null }) {
  if (!order) return null;

  return createPortal(
    <div
      className="kitchen-ticket-print-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(1, 50, 48, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1000
      }}
    >
      <div
        className="fade-in kitchen-ticket-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border)'
        }}
      >
        {/* Tiêu đề khi in phiếu nhiệt */}
        <div
          className="print-only"
          style={{
            textAlign: 'center',
            padding: '0.75rem 1rem 0.5rem',
            borderBottom: '1px dashed #000000'
          }}
        >
          <img
            src="/logo-bep-tay-bac.png"
            alt="Logo Bếp Tây Bắc"
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              objectFit: 'cover',
              display: 'block',
              margin: '0 auto 0.35rem'
            }}
          />
          <div style={{ fontWeight: '900', fontSize: '1.05rem' }}>BẾP TÂY BẮC</div>
          <div style={{ fontSize: '0.78rem' }}>Thu Lũm, Lai Châu • Phiếu Bếp / Hóa Đơn</div>
        </div>

        {/* Header Modal */}
        <div
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--white)',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: '#a0c4c1', fontWeight: '600' }}>
              CHI TIẾT ĐƠN HÀNG BẾP
            </div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: '900' }}>{order.id}</h2>
          </div>
          <button
            type="button"
            className="no-print"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              color: 'var(--white)',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Nội dung chi tiết */}
        <div style={{ padding: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.25rem'
            }}
          >
            <StatusBadge status={order.status} size="md" />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.85rem',
                color: 'var(--text-muted)'
              }}
            >
              <Clock size={14} /> Đặt lúc: {new Date(order.createdAt).toLocaleString('vi-VN')}
            </div>
          </div>

          {/* Thông tin khách hàng */}
          <div
            style={{
              backgroundColor: 'var(--background)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.15rem',
              marginBottom: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              fontSize: '0.925rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={16} color="var(--accent)" />
              <span><strong>Khách hàng:</strong> {order.customer?.name}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Phone size={16} color="var(--accent)" />
              <span><strong>Số điện thoại:</strong> {order.customer?.phone}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.88rem' }}>
              <span>
                <strong>Hình thức:</strong>{' '}
                {order.diningType === 'takeaway'
                  ? 'Mang về'
                  : order.tableNumber
                  ? `Ăn tại quán (${order.tableNumber})`
                  : 'Ăn tại quán'}
              </span>
              <span>•</span>
              <span>
                <strong>Thanh toán:</strong>{' '}
                {order.paymentMethod === 'qr'
                  ? 'Chuyển khoản QR'
                  : order.paymentMethod === 'ewallet'
                  ? 'Ví điện tử'
                  : 'Tiền mặt'}
              </span>
            </div>
            {order.note && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <FileText size={16} color="var(--status-pending)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span><strong>Ghi chú cho bếp:</strong> {order.note}</span>
              </div>
            )}
          </div>

          {/* Danh sách món */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h3
              style={{
                fontSize: '1rem',
                fontWeight: '800',
                color: 'var(--primary)',
                marginBottom: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <Receipt size={17} color="var(--accent)" /> Danh sách món cần chế biến
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {(order.items || []).map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '0.6rem',
                    borderBottom: '1px solid rgba(1, 50, 48, 0.08)',
                    fontSize: '0.95rem'
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--accent)', marginRight: '6px' }}>
                      {item.quantity}×
                    </strong>
                    <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{item.name}</span>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Đơn giá: {formatCurrency(item.price)}
                    </div>
                  </div>
                  <strong style={{ color: 'var(--primary)' }}>
                    {formatCurrency(item.price * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          {/* Tổng tiền */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '1rem',
              marginBottom: '1.25rem',
              borderTop: '2px dashed var(--border)'
            }}
          >
            <span style={{ fontWeight: '700', color: 'var(--primary)' }}>Tổng giá trị đơn</span>
            <span style={{ fontWeight: '900', fontSize: '1.35rem', color: 'var(--accent)' }}>
              {formatCurrency(order.total)}
            </span>
          </div>

          {/* Footer hành động */}
          <div
            className="no-print"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}
          >
            <Button
              variant="outline"
              size="md"
              icon={<Printer size={16} />}
              onClick={() => window.print()}
            >
              In phiếu bếp
            </Button>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
              {actions}
              <Button variant="outline" size="md" onClick={onClose}>
                Đóng
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
