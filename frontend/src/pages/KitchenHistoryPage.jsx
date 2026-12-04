import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  ArrowLeft,
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  Eye,
  Trash2,
  FileText,
  Search,
  X,
  FileSpreadsheet
} from 'lucide-react';
import Button from '../components/Button';
import StatusBadge from '../components/kitchen/StatusBadge';
import OrderDetail from '../components/kitchen/OrderDetail';
import {
  getKitchenHistory,
  deleteHistoryRecord,
  calculateCompletedRevenue
} from '../services/kitchenHistoryService';
import { ORDER_STATUSES } from '../services/orderService';
import { normalizeVietnamese, matchesSearch } from '../utils/textUtils';
import { exportHistoryRecordsToExcel } from '../utils/excelExport';
import { formatCurrency } from '../data/menuData';

export default function KitchenHistoryPage() {
  const [records, setRecords] = useState(() => getKitchenHistory());
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(records[0]?.id || null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const cleanQuery = normalizeVietnamese(searchQuery);

  // Lọc theo ngày, mã ca, ghi chú ca, mã đơn, tên/SĐT khách, số bàn hoặc tên món ăn
  const filteredRecords = records
    .map((record) => {
      if (!cleanQuery) return { ...record, matchedOrders: record.orders || [] };

      const recordMetaMatch =
        matchesSearch(record.id, searchQuery) ||
        matchesSearch(record.dateLabel, searchQuery) ||
        matchesSearch(record.note, searchQuery);

      if (recordMetaMatch) {
        return { ...record, matchedOrders: record.orders || [] };
      }

      const matchedOrders = (record.orders || []).filter((order) => {
        const matchOrder =
          matchesSearch(order.id, searchQuery) ||
          matchesSearch(order.customer?.name, searchQuery) ||
          matchesSearch(order.customer?.phone, searchQuery) ||
          matchesSearch(order.tableNumber, searchQuery) ||
          (order.items || []).some((it) => matchesSearch(it.name, searchQuery));
        return matchOrder;
      });

      return matchedOrders.length > 0 ? { ...record, matchedOrders } : null;
    })
    .filter(Boolean);

  // Luôn tính lại trực tiếp từ các đơn Đã hoàn thành (Ready)
  const totalRevenue = records.reduce(
    (sum, r) => sum + calculateCompletedRevenue(r.orders),
    0
  );
  const totalReadyOrders = records.reduce(
    (sum, r) =>
      sum +
      (r.orders || []).filter((o) => o.status === ORDER_STATUSES.READY).length,
    0
  );

  const handleDeleteRecord = (id) => {
    const next = deleteHistoryRecord(id);
    setRecords(next);
    if (expandedId === id) {
      setExpandedId(next[0]?.id || null);
    }
  };

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      {/* Header Lịch sử bếp */}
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
              <History size={24} color="var(--white)" />
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', lineHeight: '1.2' }}>
                Lịch Sử Ngày Làm Việc
              </h1>
              <p style={{ fontSize: '0.875rem', color: '#b5c9c7' }}>
                Lưu trữ toàn bộ đơn hàng và doanh thu sau mỗi ngày chốt ca tại bếp
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            {/* Ô tìm kiếm trong lịch sử */}
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '11px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#8faea9',
                  pointerEvents: 'none'
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm ngày, mã đơn, khách, món..."
                style={{
                  padding: '0.48rem 2rem 0.48rem 2.1rem',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  color: 'var(--white)',
                  fontSize: '0.86rem',
                  outline: 'none',
                  minWidth: '235px'
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa tìm kiếm"
                  style={{
                    position: 'absolute',
                    right: '9px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#d7e5e3',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <Button
              variant="primary"
              size="sm"
              disabled={records.length === 0}
              style={{ backgroundColor: 'var(--status-ready)' }}
              icon={<FileSpreadsheet size={15} />}
              onClick={() =>
                exportHistoryRecordsToExcel(records, {
                  title: 'Báo cáo toàn bộ Lịch sử Bếp Tây Bắc'
                })
              }
            >
              Xuất Excel tất cả
            </Button>

            <Link to="/kitchen">
              <Button variant="accent" size="sm" icon={<ArrowLeft size={15} />}>
                Quay lại Màn hình Bếp
              </Button>
            </Link>
          </div>
        </div>

        {/* Tổng quan lịch sử */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.75rem'
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 1rem',
              borderLeft: '4px solid var(--accent)'
            }}
          >
            <div style={{ fontSize: '0.82rem', color: '#b5c9c7' }}>Số ngày đã chốt</div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900' }}>{records.length}</div>
          </div>
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 1rem',
              borderLeft: '4px solid var(--status-preparing)'
            }}
          >
            <div style={{ fontSize: '0.82rem', color: '#b5c9c7' }}>Tổng đơn hoàn thành</div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900' }}>{totalReadyOrders}</div>
          </div>
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 'var(--radius-md)',
              padding: '0.75rem 1rem',
              borderLeft: '4px solid var(--status-ready)'
            }}
          >
            <div style={{ fontSize: '0.82rem', color: '#b5c9c7' }}>Tổng doanh thu hoàn thành</div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--accent)' }}>
              {formatCurrency(totalRevenue)}
            </div>
          </div>
        </div>
      </div>

      {/* Trạng thái chưa có lịch sử */}
      {records.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--white)',
            borderRadius: 'var(--radius-lg)',
            padding: '3.5rem 1.5rem',
            textAlign: 'center',
            border: '1px dashed var(--border)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(1, 50, 48, 0.08)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem'
            }}
          >
            <History size={30} />
          </div>
          <h3 style={{ color: 'var(--primary)', fontSize: '1.3rem', fontWeight: '800', marginBottom: '0.5rem' }}>
            Chưa có lịch sử ngày làm việc nào
          </h3>
          <p style={{ color: 'var(--text-muted)', maxWidth: '460px', margin: '0 auto 1.5rem', fontSize: '0.95rem' }}>
            Khi hoàn tất 1 ngày làm việc tại <strong>Màn hình Bếp</strong>, hãy bấm nút <strong>"Chốt ngày"</strong> để lưu toàn bộ đơn hàng vào đây.
          </p>
          <Link to="/kitchen">
            <Button variant="accent" icon={<ArrowLeft size={16} />}>
              Về Màn hình Bếp
            </Button>
          </Link>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--white)',
            borderRadius: 'var(--radius-lg)',
            padding: '2.5rem 1.5rem',
            textAlign: 'center',
            border: '1px dashed var(--border)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.95rem' }}>
            Không tìm thấy bản ghi lịch sử nào khớp với từ khóa "<strong>{searchQuery}</strong>".
          </p>
          <Button variant="accent" size="sm" onClick={() => setSearchQuery('')}>
            Xóa tìm kiếm
          </Button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredRecords.map((record) => {
            const isOpen = cleanQuery ? true : expandedId === record.id;
            const visibleOrders = record.matchedOrders || record.orders || [];
            const recordCompletedRevenue = calculateCompletedRevenue(record.orders);
            const recordReadyCount = (record.orders || []).filter(
              (o) => o.status === ORDER_STATUSES.READY
            ).length;
            const recordCancelledCount = (record.orders || []).filter(
              (o) => o.status === ORDER_STATUSES.CANCELLED
            ).length;
            return (
              <div
                key={record.id}
                style={{
                  backgroundColor: 'var(--white)',
                  borderRadius: 'var(--radius-lg)',
                  border: `1.5px solid ${isOpen ? 'var(--accent)' : 'var(--border)'}`,
                  boxShadow: 'var(--shadow-sm)',
                  overflow: 'hidden'
                }}
              >
                {/* Thanh tiêu đề ngày làm việc */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : record.id)}
                  style={{
                    width: '100%',
                    padding: '1.15rem 1.35rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    backgroundColor: isOpen ? 'rgba(255, 106, 31, 0.05)' : 'var(--white)',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <Calendar size={16} color="var(--accent)" />
                      <strong style={{ color: 'var(--primary)', fontSize: '1.08rem', textTransform: 'capitalize' }}>
                        {record.dateLabel}
                      </strong>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          backgroundColor: 'var(--background)',
                          color: 'var(--text-muted)',
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-full)',
                          fontWeight: '700'
                        }}
                      >
                        {record.id}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.84rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={13} /> Chốt lúc {new Date(record.closedAt).toLocaleTimeString('vi-VN')}
                      </span>
                      <span>•</span>
                      <span>Tổng: <strong>{record.summary?.totalOrders} đơn</strong></span>
                      <span style={{ color: 'var(--status-ready)' }}>
                        Hoàn thành: <strong>{recordReadyCount}</strong>
                      </span>
                      <span style={{ color: 'var(--status-cancelled)' }}>
                        Hủy: <strong>{recordCancelledCount}</strong>
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Doanh thu hoàn thành</div>
                      <strong style={{ color: 'var(--accent)', fontSize: '1.2rem' }}>
                        {formatCurrency(recordCompletedRevenue)}
                      </strong>
                    </div>
                    {isOpen ? (
                      <ChevronUp size={20} color="var(--accent)" />
                    ) : (
                      <ChevronDown size={20} color="var(--primary)" />
                    )}
                  </div>
                </button>

                {/* Danh sách đơn hàng đã lưu trong ngày */}
                {isOpen && (
                  <div
                    className="fade-in"
                    style={{
                      padding: '1rem 1.35rem 1.35rem',
                      borderTop: '1px solid var(--border)',
                      backgroundColor: 'var(--background)'
                    }}
                  >
                    {record.note && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontSize: '0.86rem',
                          color: 'var(--primary)',
                          backgroundColor: 'var(--white)',
                          padding: '0.6rem 0.9rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border)',
                          marginBottom: '0.9rem'
                        }}
                      >
                        <FileText size={15} color="var(--accent)" />
                        <span><strong>Ghi chú ca:</strong> {record.note}</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '1rem' }}>
                      {visibleOrders.map((order) => (
                        <div
                          key={order.id}
                          style={{
                            backgroundColor: 'var(--white)',
                            borderRadius: 'var(--radius-md)',
                            padding: '0.75rem 1rem',
                            border: '1px solid var(--border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '0.75rem'
                          }}
                        >
                          <div>
                            <strong style={{ color: 'var(--primary)', marginRight: '0.6rem' }}>
                              {order.id}
                            </strong>
                            <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                              {order.customer?.name} ({order.customer?.phone}) •{' '}
                              {new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <strong
                              style={{
                                color:
                                  order.status === ORDER_STATUSES.READY
                                    ? 'var(--accent)'
                                    : 'var(--text-muted)',
                                textDecoration:
                                  order.status === ORDER_STATUSES.READY
                                    ? 'none'
                                    : 'line-through'
                              }}
                              title={
                                order.status === ORDER_STATUSES.READY
                                  ? 'Đã tính vào doanh thu'
                                  : 'Không tính vào doanh thu'
                              }
                            >
                              {formatCurrency(order.total)}
                            </strong>
                            <StatusBadge status={order.status} size="sm" />
                            <Button
                              variant="outline"
                              size="sm"
                              icon={<Eye size={14} />}
                              onClick={() => setSelectedOrder(order)}
                              style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
                            >
                              Chi tiết
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<FileSpreadsheet size={14} />}
                        onClick={() =>
                          exportHistoryRecordsToExcel([record], {
                            fileName: `bep-tay-bac-${record.id}.xlsx`,
                            title: `Báo cáo ${record.dateLabel} (${record.id})`
                          })
                        }
                      >
                        Xuất Excel ngày này
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        style={{ color: 'var(--status-cancelled)' }}
                        icon={<Trash2 size={14} />}
                        onClick={() => handleDeleteRecord(record.id)}
                      >
                        Xóa bản ghi ngày này
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal xem chi tiết 1 đơn trong lịch sử */}
      <OrderDetail
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
