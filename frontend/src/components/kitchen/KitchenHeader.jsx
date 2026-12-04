import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChefHat,
  RefreshCw,
  Search,
  History,
  CalendarCheck,
  FileSpreadsheet
} from 'lucide-react';
import Button from '../Button';

export default function KitchenHeader({
  counts = { Pending: 0, Preparing: 0, Ready: 0, Cancelled: 0 },
  totalOrders = 0,
  historyCount = 0,
  searchQuery = '',
  onSearchChange,
  onRefresh,
  onOpenCloseDay,
  onOpenSheetsModal,
  sheetsEnabled = false
}) {
  const stats = [
    { key: 'Pending', label: 'Đơn mới', color: 'var(--status-pending)', count: counts.Pending || 0 },
    { key: 'Preparing', label: 'Đang nấu', color: 'var(--status-preparing)', count: counts.Preparing || 0 },
    { key: 'Ready', label: 'Hoàn thành', color: 'var(--status-ready)', count: counts.Ready || 0 },
    { key: 'Cancelled', label: 'Đã hủy', color: 'var(--status-cancelled)', count: counts.Cancelled || 0 }
  ];

  return (
    <div
      style={{
        backgroundColor: 'var(--primary)',
        color: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem 1.75rem',
        marginBottom: '1.5rem',
        boxShadow: 'var(--shadow-md)'
      }}
    >
      {/* Hàng trên: Tiêu đề + Tìm kiếm + Lịch sử + Chốt ngày + Làm mới */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              backgroundColor: 'var(--accent)',
              padding: '0.6rem',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ChefHat size={24} color="var(--white)" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '800', lineHeight: '1.2' }}>
              Màn Hình Điều Phối Bếp
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#b5c9c7' }}>
              Điều phối đơn hàng tại bếp • Tổng cộng <strong>{totalOrders}</strong> đơn hôm nay
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {/* Tìm kiếm nhanh đơn trong bếp */}
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#8faea9'
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
              placeholder="Tìm mã đơn, tên khách..."
              style={{
                padding: '0.48rem 0.9rem 0.48rem 2.15rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: 'var(--white)',
                fontSize: '0.875rem',
                outline: 'none',
                minWidth: '195px'
              }}
            />
          </div>

          {/* Nút cấu hình Tự động đồng bộ Google Sheets */}
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenSheetsModal}
            style={{
              backgroundColor: sheetsEnabled
                ? 'rgba(22, 163, 74, 0.28)'
                : 'rgba(255, 255, 255, 0.12)',
              border: `1px solid ${
                sheetsEnabled ? 'rgba(74, 222, 128, 0.7)' : 'rgba(255, 255, 255, 0.22)'
              }`
            }}
            icon={<FileSpreadsheet size={15} />}
          >
            {sheetsEnabled ? 'Google Sheets • Bật' : 'Google Sheets'}
          </Button>

          {/* Nút chuyển sang trang Lịch sử làm việc */}
          <Link to="/kitchen/history">
            <Button
              variant="primary"
              size="sm"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                border: '1px solid rgba(255, 255, 255, 0.22)'
              }}
              icon={<History size={15} />}
            >
              Lịch sử{historyCount > 0 ? ` (${historyCount})` : ''}
            </Button>
          </Link>

          {/* Nút Chốt ngày làm việc & lưu lịch sử */}
          <Button
            variant="primary"
            size="sm"
            disabled={totalOrders === 0}
            onClick={onOpenCloseDay}
            style={{
              backgroundColor: 'var(--status-ready)'
            }}
            icon={<CalendarCheck size={15} />}
          >
            Chốt ngày
          </Button>

          <Button
            variant="accent"
            size="sm"
            onClick={onRefresh}
            icon={<RefreshCw size={15} />}
          >
            Làm mới
          </Button>
        </div>
      </div>

      {/* Hàng dưới: Bộ đếm số đơn 4 nhóm trạng thái */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.75rem'
        }}
      >
        {stats.map((stat) => (
          <div
            key={stat.key}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 1rem',
              borderLeft: `4px solid ${stat.color}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <span style={{ fontSize: '0.875rem', color: '#d7e5e3', fontWeight: '600' }}>
              {stat.label}
            </span>
            <span style={{ fontSize: '1.35rem', fontWeight: '900', color: 'var(--white)' }}>
              {stat.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
