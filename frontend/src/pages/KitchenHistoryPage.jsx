import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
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
  FileSpreadsheet,
  Utensils,
  ShoppingBag,
  Phone,
  Banknote,
  QrCode,
  Wallet,
  Flame,
  CheckCircle2
} from 'lucide-react';
import Button from '../components/Button';
import StatusBadge from '../components/kitchen/StatusBadge';
import OrderDetail from '../components/kitchen/OrderDetail';
import Loading from '../components/Loading';
import {
  getKitchenHistory,
  fetchKitchenHistory,
  deleteHistoryRecordAsync,
  calculateCompletedRevenue,
  KITCHEN_HISTORY_STORAGE_KEY
} from '../services/kitchenHistoryService';
import { getKitchenOrders, changeKitchenOrderStatus } from '../services/kitchenService';
import { ORDER_STATUSES, ORDERS_STORAGE_KEY } from '../services/orderService';
import { USE_MOCK } from '../services/api';
import { subscribeKitchenUpdates } from '../services/websocket';
import { matchesSearch } from '../utils/textUtils';
import { exportHistoryRecordsToExcel, exportOrdersToExcel } from '../utils/excelExport';
import { formatCurrency } from '../data/menuData';

function formatDateDdMmYyyy(isoOrDate) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}/${d.getFullYear()}`;
}

function getPaymentMeta(method) {
  if (method === 'qr') return { label: 'Chuyển khoản QR', Icon: QrCode };
  if (method === 'ewallet') return { label: 'Ví điện tử', Icon: Wallet };
  return { label: 'Tiền mặt', Icon: Banknote };
}

export default function KitchenHistoryPage() {
  const [liveOrders, setLiveOrders] = useState([]);
  const [records, setRecords] = useState(() => getKitchenHistory());
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedDining, setSelectedDining] = useState('all');
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadAllDailyData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [active, history] = await Promise.all([
        getKitchenOrders().catch(() => []),
        fetchKitchenHistory().catch(() => getKitchenHistory())
      ]);
      setLiveOrders(Array.isArray(active) ? active : []);
      setRecords(Array.isArray(history) ? history : []);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllDailyData(false);
  }, [loadAllDailyData]);

  // Tự động đồng bộ khi có đơn mới hoặc cập nhật ở tab khác (Mock mode)
  useEffect(() => {
    const handleStorage = (event) => {
      if (
        event.key === ORDERS_STORAGE_KEY ||
        event.key === KITCHEN_HISTORY_STORAGE_KEY
      ) {
        loadAllDailyData(true);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadAllDailyData]);

  // Tự động cập nhật realtime qua WebSocket khi chạy Backend thật / Docker
  useEffect(() => {
    if (USE_MOCK) return undefined;
    return subscribeKitchenUpdates((payload) => {
      if (payload?.event === 'OrderCreated' || payload?.event === 'OrderStatusChanged') {
        loadAllDailyData(true);
      }
    });
  }, [loadAllDailyData]);

  // Gom toàn bộ đơn đang hoạt động (theo ngày) + các ngày đã chốt lịch sử
  const dayGroups = useMemo(() => {
    const groups = [];
    const archivedOrderIds = new Set();

    records.forEach((rec) => {
      (rec.orders || []).forEach((o) => archivedOrderIds.add(o.id));
    });

    // Nhóm các đơn đang hoạt động trên bếp theo ngày dd/MM/yyyy
    const liveByDate = new Map();
    liveOrders.forEach((order) => {
      if (archivedOrderIds.has(order.id)) return;
      const dateStr = formatDateDdMmYyyy(order.createdAt) || formatDateDdMmYyyy(new Date());
      const list = liveByDate.get(dateStr) || [];
      list.push(order);
      liveByDate.set(dateStr, list);
    });

    Array.from(liveByDate.entries())
      .sort((a, b) => {
        const [da, ma, ya] = a[0].split('/').map(Number);
        const [db, mb, yb] = b[0].split('/').map(Number);
        return new Date(yb, mb - 1, db) - new Date(ya, ma - 1, da);
      })
      .forEach(([dateStr, orders]) => {
        groups.push({
          key: `live-${dateStr}`,
          dateStr,
          title: `Ngày ${dateStr}`,
          isLive: true,
          sortTime: Math.max(...orders.map((o) => new Date(o.createdAt).getTime() || 0)),
          orders,
          record: null
        });
      });

    // Thêm các ngày đã chốt trong Lịch sử
    records.forEach((rec) => {
      const firstOrderDate = rec.orders?.[0]?.createdAt
        ? formatDateDdMmYyyy(rec.orders[0].createdAt)
        : formatDateDdMmYyyy(rec.closedAt);
      groups.push({
        key: rec.id,
        dateStr: firstOrderDate,
        title: `Ngày ${firstOrderDate}`,
        subtitle: rec.dateLabel,
        isLive: false,
        sortTime: new Date(rec.closedAt).getTime() || 0,
        orders: rec.orders || [],
        record: rec
      });
    });

    return groups.sort((a, b) => b.sortTime - a.sortTime);
  }, [liveOrders, records]);

  // Thống kê pill lọc theo ngày
  const datePills = useMemo(() => {
    const map = new Map();
    dayGroups.forEach((g) => {
      const current = map.get(g.dateStr) || 0;
      map.set(g.dateStr, current + g.orders.length);
    });
    return Array.from(map.entries()).map(([dateStr, count]) => ({ dateStr, count }));
  }, [dayGroups]);

  const totalOrderCount = useMemo(
    () => dayGroups.reduce((sum, g) => sum + g.orders.length, 0),
    [dayGroups]
  );

  // Lọc đơn trong từng nhóm ngày
  const filteredGroups = useMemo(() => {
    return dayGroups
      .filter((g) => selectedDate === 'all' || g.dateStr === selectedDate)
      .map((g) => {
        const matchedOrders = g.orders.filter((order) => {
          if (selectedStatus !== 'all' && order.status !== selectedStatus) return false;
          if (selectedDining !== 'all' && (order.diningType || 'dine_in') !== selectedDining) {
            return false;
          }
          if (!searchQuery.trim()) return true;
          return (
            matchesSearch(order.id, searchQuery) ||
            matchesSearch(order.customer?.name, searchQuery) ||
            matchesSearch(order.customer?.phone, searchQuery) ||
            matchesSearch(order.tableNumber, searchQuery) ||
            matchesSearch(order.note, searchQuery) ||
            (order.items || []).some((it) => matchesSearch(it.name, searchQuery))
          );
        });
        return matchedOrders.length > 0 ? { ...g, matchedOrders } : null;
      })
      .filter(Boolean);
  }, [dayGroups, selectedDate, selectedStatus, selectedDining, searchQuery]);

  const handleToggleGroup = (key) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDeleteRecord = async (id) => {
    try {
      const next = await deleteHistoryRecordAsync(id);
      setRecords(next);
    } catch {
      // Giữ nguyên danh sách nếu xóa lỗi
    }
  };

  const handleQuickStatus = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      await changeKitchenOrderStatus(orderId, nextStatus);
      await loadAllDailyData(true);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportAll = () => {
    if (records.length > 0) {
      exportHistoryRecordsToExcel(records, {
        title: 'Báo cáo Theo dõi Đơn hàng Hàng ngày — Bếp Tây Bắc'
      });
    } else if (liveOrders.length > 0) {
      exportOrdersToExcel(liveOrders);
    }
  };

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      {/* Header Theo dõi đơn hàng hàng ngày */}
      <div
        style={{
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.35rem 1.5rem',
          marginBottom: '1.25rem',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.1rem'
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.74rem',
                fontWeight: '800',
                letterSpacing: '0.6px',
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                marginBottom: '0.2rem'
              }}
            >
              QUẢN LÝ ĐƠN HÀNG THEO NGÀY • {totalOrderCount} ĐƠN
            </div>
            <h1
              style={{
                fontSize: '1.7rem',
                fontWeight: '900',
                color: 'var(--primary)',
                lineHeight: '1.2'
              }}
            >
              Theo dõi đơn hàng <span style={{ color: 'var(--accent)' }}>hàng ngày</span>
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Button
              variant="outline"
              size="sm"
              disabled={totalOrderCount === 0}
              icon={<FileSpreadsheet size={15} />}
              onClick={handleExportAll}
            >
              Xuất Excel
            </Button>
            <Link to="/kitchen">
              <Button variant="primary" size="sm" icon={<ArrowLeft size={15} />}>
                Màn hình Bếp
              </Button>
            </Link>
          </div>
        </div>

        {/* Thanh tìm kiếm + pill chọn ngày + bộ lọc Trạng thái & Hình thức */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem'
          }}
        >
          {/* Tìm mã đơn, khách, món */}
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: '200px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none'
              }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đơn, khách, món..."
              style={{
                width: '100%',
                padding: '0.46rem 2rem 0.46rem 2.2rem',
                borderRadius: 'var(--radius-full)',
                border: '1.5px solid var(--border)',
                backgroundColor: 'var(--background)',
                color: 'var(--primary)',
                fontSize: '0.86rem',
                outline: 'none'
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa tìm kiếm"
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Pill lọc theo ngày */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSelectedDate('all')}
              style={{
                padding: '0.42rem 0.85rem',
                borderRadius: 'var(--radius-full)',
                border: `1.5px solid ${selectedDate === 'all' ? 'var(--primary)' : 'var(--border)'}`,
                backgroundColor: selectedDate === 'all' ? 'var(--primary)' : 'var(--white)',
                color: selectedDate === 'all' ? 'var(--white)' : 'var(--primary)',
                fontSize: '0.82rem',
                fontWeight: '700'
              }}
            >
              Tất cả ngày ({dayGroups.length})
            </button>

            {datePills.map((pill) => {
              const active = selectedDate === pill.dateStr;
              return (
                <button
                  key={pill.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(pill.dateStr)}
                  style={{
                    padding: '0.42rem 0.85rem',
                    borderRadius: 'var(--radius-full)',
                    border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    backgroundColor: active ? 'var(--accent)' : 'var(--white)',
                    color: active ? 'var(--white)' : 'var(--primary)',
                    fontSize: '0.82rem',
                    fontWeight: '700'
                  }}
                >
                  {pill.dateStr} ({pill.count})
                </button>
              );
            })}
          </div>

          {/* Lọc Trạng thái & Hình thức */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Lọc trạng thái"
            style={{
              padding: '0.44rem 0.8rem',
              borderRadius: 'var(--radius-full)',
              border: '1.5px solid var(--border)',
              backgroundColor: 'var(--white)',
              color: 'var(--primary)',
              fontSize: '0.82rem',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value={ORDER_STATUSES.PENDING}>Đơn mới</option>
            <option value={ORDER_STATUSES.PREPARING}>Đang chế biến</option>
            <option value={ORDER_STATUSES.READY}>Hoàn thành</option>
            <option value={ORDER_STATUSES.CANCELLED}>Đã hủy</option>
          </select>

          <select
            value={selectedDining}
            onChange={(e) => setSelectedDining(e.target.value)}
            aria-label="Lọc hình thức"
            style={{
              padding: '0.44rem 0.8rem',
              borderRadius: 'var(--radius-full)',
              border: '1.5px solid var(--border)',
              backgroundColor: 'var(--white)',
              color: 'var(--primary)',
              fontSize: '0.82rem',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            <option value="all">Tất cả hình thức</option>
            <option value="dine_in">Ăn tại quán</option>
            <option value="takeaway">Mang về</option>
          </select>
        </div>
      </div>

      {/* Nội dung danh sách theo từng ngày */}
      {loading ? (
        <Loading text="Đang tải bảng theo dõi đơn hàng..." />
      ) : filteredGroups.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--white)',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 1.5rem',
            textAlign: 'center',
            border: '1px dashed var(--border)',
            boxShadow: 'var(--shadow-sm)'
          }}
        >
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.95rem' }}>
            {totalOrderCount === 0
              ? 'Chưa có đơn hàng nào được ghi nhận.'
              : 'Không tìm thấy đơn hàng nào phù hợp với bộ lọc hiện tại.'}
          </p>
          {totalOrderCount > 0 && (
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedDate('all');
                setSelectedStatus('all');
                setSelectedDining('all');
              }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {filteredGroups.map((group) => {
            const isCollapsed = Boolean(collapsedGroups[group.key]);
            const dayRevenue = calculateCompletedRevenue(group.matchedOrders);

            return (
              <div
                key={group.key}
                style={{
                  backgroundColor: 'var(--background)',
                  borderRadius: 'var(--radius-lg)',
                  border: `1.5px solid ${group.isLive ? 'var(--accent)' : 'var(--border)'}`,
                  boxShadow: 'var(--shadow-sm)',
                  overflow: 'hidden'
                }}
              >
                {/* Thanh tiêu đề nhóm ngày */}
                <button
                  type="button"
                  onClick={() => handleToggleGroup(group.key)}
                  style={{
                    width: '100%',
                    padding: '0.95rem 1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    backgroundColor: 'var(--white)',
                    borderBottom: isCollapsed ? 'none' : '1px solid var(--border)',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    {isCollapsed ? (
                      <ChevronDown size={18} color="var(--primary)" />
                    ) : (
                      <ChevronUp size={18} color="var(--accent)" />
                    )}
                    <Calendar size={17} color="var(--accent)" />
                    <strong style={{ color: 'var(--primary)', fontSize: '1.08rem' }}>
                      {group.title}
                    </strong>
                    <span
                      style={{
                        backgroundColor: 'var(--primary)',
                        color: 'var(--white)',
                        padding: '2px 10px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.78rem',
                        fontWeight: '700'
                      }}
                    >
                      {group.matchedOrders.length} đơn
                    </span>
                    {group.isLive ? (
                      <span
                        style={{
                          backgroundColor: 'rgba(22, 163, 74, 0.12)',
                          color: 'var(--status-ready)',
                          padding: '2px 10px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.75rem',
                          fontWeight: '700'
                        }}
                      >
                        • Đang mở bán (Realtime)
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        Đã chốt ({group.record?.id})
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      backgroundColor: 'var(--background)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-full)',
                      padding: '0.32rem 0.9rem',
                      fontSize: '0.86rem',
                      color: 'var(--text-muted)'
                    }}
                  >
                    Tổng doanh thu ngày:{' '}
                    <strong style={{ color: 'var(--accent)', fontSize: '0.96rem' }}>
                      {formatCurrency(dayRevenue)}
                    </strong>
                  </div>
                </button>

                {/* Lưới thẻ đơn hàng trong ngày */}
                {!isCollapsed && (
                  <div className="fade-in" style={{ padding: '1rem 1.25rem 1.25rem' }}>
                    {group.record?.note && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontSize: '0.84rem',
                          color: 'var(--primary)',
                          backgroundColor: 'var(--white)',
                          padding: '0.55rem 0.85rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border)',
                          marginBottom: '0.9rem'
                        }}
                      >
                        <FileText size={14} color="var(--accent)" />
                        <span><strong>Ghi chú ca:</strong> {group.record.note}</span>
                      </div>
                    )}

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                        gap: '0.9rem'
                      }}
                    >
                      {group.matchedOrders.map((order) => {
                        const { label: payLabel, Icon: PayIcon } = getPaymentMeta(order.paymentMethod);
                        const isCancelled = order.status === ORDER_STATUSES.CANCELLED;
                        const timeLabel = new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit'
                        });
                        const isBusy = updatingId === order.id;

                        return (
                          <div
                            key={`${group.key}-${order.id}`}
                            style={{
                              backgroundColor: 'var(--white)',
                              borderRadius: 'var(--radius-md)',
                              border: '1px solid var(--border)',
                              padding: '0.95rem 1.05rem',
                              boxShadow: 'var(--shadow-sm)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.65rem',
                              opacity: isCancelled ? 0.78 : 1
                            }}
                          >
                            {/* Hàng 1: Mã đơn + Giờ + Hình thức/Bàn + Trạng thái */}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.5rem',
                                flexWrap: 'wrap'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                <strong style={{ color: 'var(--primary)', fontSize: '0.98rem', fontWeight: '900' }}>
                                  {order.id}
                                </strong>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    fontSize: '0.78rem',
                                    color: 'var(--text-muted)'
                                  }}
                                >
                                  <Clock size={12} /> {timeLabel}
                                </span>
                                {order.diningType === 'takeaway' ? (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      fontSize: '0.74rem',
                                      fontWeight: '700',
                                      backgroundColor: 'rgba(2, 132, 199, 0.1)',
                                      color: 'var(--status-preparing)',
                                      padding: '2px 8px',
                                      borderRadius: 'var(--radius-sm)'
                                    }}
                                  >
                                    <ShoppingBag size={11} /> Mang về
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      fontSize: '0.74rem',
                                      fontWeight: '700',
                                      backgroundColor: 'rgba(255, 106, 31, 0.12)',
                                      color: 'var(--accent)',
                                      padding: '2px 8px',
                                      borderRadius: 'var(--radius-sm)'
                                    }}
                                  >
                                    <Utensils size={11} />{' '}
                                    {order.tableNumber ? `Ăn tại quán • ${order.tableNumber}` : 'Ăn tại quán'}
                                  </span>
                                )}
                              </div>

                              <StatusBadge status={order.status} size="sm" />
                            </div>

                            {/* Hàng 2: Khách hàng & SĐT */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.6rem',
                                fontSize: '0.86rem',
                                color: 'var(--primary)',
                                flexWrap: 'wrap'
                              }}
                            >
                              <strong>{order.customer?.name}</strong>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  color: 'var(--text-muted)',
                                  fontSize: '0.8rem'
                                }}
                              >
                                <Phone size={12} color="var(--accent)" /> {order.customer?.phone}
                              </span>
                            </div>

                            {/* Hàng 3: Danh sách từng món dạng pill */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                              {(order.items || []).map((item, idx) => (
                                <div
                                  key={`${item.id}-${idx}`}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.42rem 0.65rem',
                                    borderRadius: 'var(--radius-sm)',
                                    backgroundColor: 'var(--background)',
                                    fontSize: '0.84rem'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700' }}>
                                      #{item.menu_item_id ?? item.id}
                                    </span>
                                    <strong style={{ color: 'var(--accent)' }}>{item.quantity}×</strong>
                                    <span
                                      style={{
                                        color: 'var(--primary)',
                                        fontWeight: '600',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                      }}
                                    >
                                      {item.name}
                                    </span>
                                  </div>
                                  <span style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}>
                                    <span style={{ color: 'var(--text-muted)', marginRight: '4px', fontSize: '0.75rem' }}>
                                      ({formatCurrency(item.price)})
                                    </span>
                                    <strong style={{ color: 'var(--primary)' }}>
                                      {formatCurrency((item.price || 0) * (item.quantity || 1))}
                                    </strong>
                                  </span>
                                </div>
                              ))}
                            </div>

                            {/* Ghi chú nếu có */}
                            {order.note && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  fontSize: '0.78rem',
                                  color: 'var(--status-pending)',
                                  backgroundColor: 'rgba(217, 119, 6, 0.08)',
                                  padding: '0.35rem 0.6rem',
                                  borderRadius: 'var(--radius-sm)',
                                  fontWeight: '600'
                                }}
                              >
                                <FileText size={13} style={{ flexShrink: 0 }} />
                                <span>Ghi chú: {order.note}</span>
                              </div>
                            )}

                            {/* Footer thẻ: Thanh toán + Tổng đơn + Nút thao tác */}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '0.5rem',
                                paddingTop: '0.5rem',
                                borderTop: '1px dashed var(--border)',
                                marginTop: 'auto'
                              }}
                            >
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '0.78rem',
                                  color: 'var(--text-muted)',
                                  fontWeight: '600'
                                }}
                              >
                                <PayIcon size={13} color="var(--accent)" /> {payLabel}
                              </span>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                  Tổng đơn:{' '}
                                  <strong
                                    style={{
                                      color: isCancelled ? 'var(--text-muted)' : 'var(--accent)',
                                      textDecoration: isCancelled ? 'line-through' : 'none',
                                      fontSize: '0.94rem'
                                    }}
                                  >
                                    {formatCurrency(order.total)}
                                  </strong>
                                </span>

                                {group.isLive && order.status === ORDER_STATUSES.PENDING && (
                                  <Button
                                    variant="accent"
                                    size="sm"
                                    disabled={isBusy}
                                    icon={<Flame size={13} />}
                                    onClick={() => handleQuickStatus(order.id, ORDER_STATUSES.PREPARING)}
                                    style={{ padding: '0.26rem 0.55rem', fontSize: '0.76rem' }}
                                  >
                                    Nhận
                                  </Button>
                                )}

                                {group.isLive && order.status === ORDER_STATUSES.PREPARING && (
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    disabled={isBusy}
                                    icon={<CheckCircle2 size={13} />}
                                    onClick={() => handleQuickStatus(order.id, ORDER_STATUSES.READY)}
                                    style={{
                                      padding: '0.26rem 0.55rem',
                                      fontSize: '0.76rem',
                                      backgroundColor: 'var(--status-ready)'
                                    }}
                                  >
                                    Xong
                                  </Button>
                                )}

                                <Button
                                  variant="outline"
                                  size="sm"
                                  icon={<Eye size={13} />}
                                  onClick={() => setSelectedOrder(order)}
                                  style={{ padding: '0.26rem 0.55rem', fontSize: '0.76rem' }}
                                >
                                  Chi tiết
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Nút Xuất Excel / Xóa riêng cho các ngày đã chốt */}
                    {group.record && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.95rem', flexWrap: 'wrap' }}>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<FileSpreadsheet size={14} />}
                          onClick={() =>
                            exportHistoryRecordsToExcel([group.record], {
                              fileName: `bep-tay-bac-${group.record.id}.xlsx`,
                              title: `Báo cáo ${group.title} (${group.record.id})`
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
                          onClick={() => handleDeleteRecord(group.record.id)}
                        >
                          Xóa bản ghi ngày này
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal xem chi tiết & in phiếu đơn hàng */}
      <OrderDetail
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}
