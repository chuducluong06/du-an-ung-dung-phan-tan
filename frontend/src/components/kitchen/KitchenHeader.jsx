import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChefHat,
  RefreshCw,
  Search,
  History,
  CalendarCheck,
  FileSpreadsheet,
  Lock,
  Volume2,
  VolumeX,
  QrCode
} from 'lucide-react';
import Button from '../Button';
import { lockKitchenSession } from './KitchenPinGate';

export default function KitchenHeader({
  counts = { Pending: 0, Preparing: 0, Ready: 0, Cancelled: 0 },
  totalOrders = 0,
  historyCount = 0,
  searchQuery = '',
  onSearchChange,
  onRefresh,
  onOpenCloseDay,
  onOpenSheetsModal,
  onOpenQrModal,
  sheetsEnabled = false,
  soundEnabled = true,
  onToggleSound
}) {
  const stats = [
    { key: 'Pending', label: 'Đơn mới chờ nhận', color: '#F59E0B', count: counts.Pending || 0, pulse: (counts.Pending || 0) > 0 },
    { key: 'Preparing', label: 'Đang chế biến', color: '#38BDF8', count: counts.Preparing || 0, pulse: false },
    { key: 'Ready', label: 'Đã hoàn thành', color: '#4ADE80', count: counts.Ready || 0, pulse: false },
    { key: 'Cancelled', label: 'Đã hủy', color: '#F87171', count: counts.Cancelled || 0, pulse: false }
  ];

  const compactBtnStyle = {
    padding: '0.42rem 0.72rem',
    fontSize: '0.82rem',
    whiteSpace: 'nowrap'
  };

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, #0D332E 0%, #07221E 100%)',
        color: 'var(--white)',
        borderRadius: 'var(--radius-xl)',
        padding: '1.35rem 1.55rem',
        marginBottom: '1.5rem',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid rgba(182, 131, 58, 0.35)'
      }}
    >
      {/* Hàng 1: Tiêu đề + Nút Khóa nhanh góc phải trên */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
          marginBottom: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #E2622D 0%, #BA4214 100%)',
              padding: '0.65rem',
              borderRadius: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(217, 83, 30, 0.38)',
              border: '1px solid rgba(255, 224, 196, 0.28)'
            }}
          >
            <ChefHat size={24} color="var(--white)" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '2px' }}>
              <span
                className="live-dot"
                style={{ width: '7px', height: '7px', backgroundColor: '#34D399' }}
              />
              <span style={{ fontSize: '0.7rem', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#E7BA73' }}>
                Hệ thống điều phối bếp (KDS)
              </span>
            </div>
            <h1 style={{ fontSize: '1.48rem', fontWeight: '800', lineHeight: '1.15' }}>
              Màn Hình Điều Phối Bếp
            </h1>
            <p style={{ fontSize: '0.84rem', color: '#BED0CD', marginTop: '2px' }}>
              Theo dõi thời gian thực • Tổng cộng <strong style={{ color: 'var(--white)' }}>{totalOrders}</strong> đơn hôm nay
            </p>
          </div>
        </div>

        {/* Thanh công cụ gọn trên 1 hàng */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.42rem',
            flexWrap: 'wrap'
          }}
        >
          {/* Tìm kiếm nhanh đơn trong bếp */}
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9AB2AE'
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
              placeholder="Tìm mã đơn, tên khách..."
              style={{
                padding: '0.44rem 0.78rem 0.44rem 2rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid rgba(255, 253, 249, 0.22)',
                backgroundColor: 'rgba(255, 253, 249, 0.1)',
                color: 'var(--white)',
                fontSize: '0.82rem',
                outline: 'none',
                width: '175px'
              }}
            />
          </div>

          {/* Bật / tắt chuông báo đơn mới */}
          <Button
            variant="primary"
            size="sm"
            onClick={onToggleSound}
            title={soundEnabled ? 'Đang bật chuông báo đơn mới' : 'Đang tắt chuông báo'}
            style={{
              ...compactBtnStyle,
              backgroundColor: soundEnabled
                ? 'rgba(217, 83, 30, 0.28)'
                : 'rgba(255, 253, 249, 0.1)',
              border: `1px solid ${
                soundEnabled ? 'rgba(245, 154, 91, 0.65)' : 'rgba(255, 253, 249, 0.2)'
              }`
            }}
            icon={soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          >
            {soundEnabled ? 'Chuông' : 'Tắt tiếng'}
          </Button>

          {/* Nút tạo & in mã QR từng bàn */}
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenQrModal}
            style={{
              ...compactBtnStyle,
              backgroundColor: 'rgba(255, 253, 249, 0.11)',
              border: '1px solid rgba(255, 253, 249, 0.22)'
            }}
            icon={<QrCode size={14} />}
          >
            QR Bàn
          </Button>

          {/* Nút cấu hình Tự động đồng bộ Google Sheets */}
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenSheetsModal}
            title="Cấu hình tự động đồng bộ Google Sheets"
            style={{
              ...compactBtnStyle,
              backgroundColor: sheetsEnabled
                ? 'rgba(21, 128, 61, 0.32)'
                : 'rgba(255, 253, 249, 0.11)',
              border: `1px solid ${
                sheetsEnabled ? 'rgba(74, 222, 128, 0.7)' : 'rgba(255, 253, 249, 0.22)'
              }`
            }}
            icon={<FileSpreadsheet size={14} />}
          >
            {sheetsEnabled ? 'Sheets • Bật' : 'Sheets'}
          </Button>

          {/* Nút chuyển sang trang Theo dõi ngày */}
          <Link to="/kitchen/history">
            <Button
              variant="primary"
              size="sm"
              style={{
                ...compactBtnStyle,
                backgroundColor: 'rgba(255, 253, 249, 0.11)',
                border: '1px solid rgba(255, 253, 249, 0.22)'
              }}
              icon={<History size={14} />}
            >
              Theo dõi ngày{historyCount > 0 ? ` (${historyCount})` : ''}
            </Button>
          </Link>

          {/* Nút Chốt ngày làm việc & lưu lịch sử */}
          <Button
            variant="primary"
            size="sm"
            disabled={totalOrders === 0}
            onClick={onOpenCloseDay}
            style={{
              ...compactBtnStyle,
              backgroundColor: 'var(--status-ready)',
              border: '1px solid rgba(134, 239, 172, 0.35)'
            }}
            icon={<CalendarCheck size={14} />}
          >
            Chốt ngày
          </Button>

          <Button
            variant="accent"
            size="sm"
            onClick={onRefresh}
            style={compactBtnStyle}
            icon={<RefreshCw size={14} />}
          >
            Làm mới
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={lockKitchenSession}
            title="Khóa màn hình bếp"
            style={{
              ...compactBtnStyle,
              backgroundColor: 'rgba(255, 253, 249, 0.09)',
              border: '1px solid rgba(255, 253, 249, 0.2)'
            }}
            icon={<Lock size={14} />}
          >
            Khóa
          </Button>
        </div>
      </div>

      {/* Hàng dưới: Bộ đếm số đơn 4 nhóm trạng thái */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '0.8rem'
        }}
      >
        {stats.map((stat) => (
          <div
            key={stat.key}
            style={{
              backgroundColor: 'rgba(255, 253, 249, 0.07)',
              borderRadius: 'var(--radius-md)',
              padding: '0.78rem 1.05rem',
              border: '1px solid rgba(255, 253, 249, 0.1)',
              borderLeft: `4px solid ${stat.color}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              {stat.pulse && (
                <span
                  className="live-dot"
                  style={{ width: '7px', height: '7px', backgroundColor: stat.color, flexShrink: 0 }}
                />
              )}
              <span style={{ fontSize: '0.84rem', color: '#D7E5E3', fontWeight: '600' }}>
                {stat.label}
              </span>
            </div>
            <span
              style={{
                fontSize: '1.42rem',
                fontWeight: '800',
                color: 'var(--white)',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1
              }}
            >
              {stat.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
