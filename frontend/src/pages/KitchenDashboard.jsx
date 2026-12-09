import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  CheckCircle2,
  XCircle,
  CalendarCheck,
  AlertTriangle,
  History,
  Clock
} from 'lucide-react';
import KitchenHeader from '../components/kitchen/KitchenHeader';
import OrderColumn from '../components/kitchen/OrderColumn';
import OrderDetail from '../components/kitchen/OrderDetail';
import SheetsSyncModal from '../components/kitchen/SheetsSyncModal';
import TableQrModal from '../components/kitchen/TableQrModal';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';
import { STATUS_META } from '../components/kitchen/StatusBadge';
import {
  getKitchenOrders,
  changeKitchenOrderStatus
} from '../services/kitchenService';
import {
  archiveWorkday,
  archiveWorkdayAsync,
  archivePastDayOrders,
  getKitchenHistory,
  fetchKitchenHistory,
  calculateCompletedRevenue
} from '../services/kitchenHistoryService';
import { ORDER_STATUSES, ORDERS_STORAGE_KEY } from '../services/orderService';
import { USE_MOCK } from '../services/api';
import { subscribeKitchenUpdates } from '../services/websocket';
import { getSheetsConfig } from '../services/sheetsSyncService';
import { isWithinWorkingHours, getWorkingHoursText } from '../utils/kitchenHours';
import {
  isKitchenSoundEnabled,
  setKitchenSoundEnabled,
  playNewOrderChime
} from '../utils/soundAlert';
import { matchesSearch } from '../utils/textUtils';
import { formatCurrency } from '../data/menuData';

const COLUMNS = [
  {
    key: ORDER_STATUSES.PENDING,
    title: 'Đơn mới',
    color: 'var(--status-pending)',
    badgeBg: 'rgba(217, 119, 6, 0.12)',
    emptyText: 'Chưa có đơn hàng mới chờ xử lý'
  },
  {
    key: ORDER_STATUSES.PREPARING,
    title: 'Đang chế biến',
    color: 'var(--status-preparing)',
    badgeBg: 'rgba(2, 132, 199, 0.12)',
    emptyText: 'Chưa có đơn nào đang chế biến'
  },
  {
    key: ORDER_STATUSES.READY,
    title: 'Hoàn thành',
    color: 'var(--status-ready)',
    badgeBg: 'rgba(22, 163, 74, 0.12)',
    emptyText: 'Chưa có đơn hàng hoàn thành'
  },
  {
    key: ORDER_STATUSES.CANCELLED,
    title: 'Đã hủy',
    color: 'var(--status-cancelled)',
    badgeBg: 'rgba(220, 38, 38, 0.12)',
    emptyText: 'Không có đơn hàng bị hủy'
  }
];

export default function KitchenDashboard() {
  const [orders, setOrders] = useState([]);
  const [historyCount, setHistoryCount] = useState(() => getKitchenHistory().length);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showCloseDayModal, setShowCloseDayModal] = useState(false);
  const [showSheetsModal, setShowSheetsModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [sheetsEnabled, setSheetsEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => isKitchenSoundEnabled());
  const [dayNote, setDayNote] = useState('');
  const [toast, setToast] = useState('');
  const [isWorkingHours, setIsWorkingHours] = useState(() => isWithinWorkingHours());
  const knownOrderIdsRef = useRef(null);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setKitchenSoundEnabled(next);
    if (next) {
      playNewOrderChime();
    }
  };

  const notifyIfNewPendingOrder = useCallback(
    (incomingOrders) => {
      if (!Array.isArray(incomingOrders)) return;
      if (knownOrderIdsRef.current === null) {
        knownOrderIdsRef.current = new Set(incomingOrders.map((o) => o.id));
        return;
      }

      let foundNewPending = false;
      incomingOrders.forEach((o) => {
        if (!knownOrderIdsRef.current.has(o.id)) {
          knownOrderIdsRef.current.add(o.id);
          if (o.status === ORDER_STATUSES.PENDING) {
            foundNewPending = true;
          }
        }
      });

      if (foundNewPending && isKitchenSoundEnabled()) {
        playNewOrderChime();
      }
    },
    []
  );

  useEffect(() => {
    getSheetsConfig()
      .then((cfg) => setSheetsEnabled(Boolean(cfg?.enabled && cfg?.webhookUrl)))
      .catch(() => {});
    fetchKitchenHistory()
      .then((list) => setHistoryCount(list.length))
      .catch(() => {});
  }, []);

  // Tự động lưu các đơn ngày cũ sang Lịch sử & chốt ngày khi đã qua giờ làm việc
  const tryAutoCloseWorkday = useCallback((currentOrders) => {
    const withinHours = isWithinWorkingHours();
    setIsWorkingHours(withinHours);

    if (!Array.isArray(currentOrders) || currentOrders.length === 0) {
      return { handled: false, remainingOrders: currentOrders || [] };
    }

    // 1. Luôn tự động tách & lưu các đơn đã xong/hủy của ngày hôm qua trở về trước
    const { archivedRecords, remainingOrders } = archivePastDayOrders(currentOrders);
    if (archivedRecords.length > 0) {
      const archivedOrderCount = archivedRecords.reduce(
        (sum, r) => sum + (r.orders?.length || 0),
        0
      );
      setHistoryCount(getKitchenHistory().length);
      setToast(
        `Đã tự động lưu ${archivedOrderCount} đơn ngày cũ (${archivedRecords
          .map((r) => r.id)
          .join(', ')}) vào Lịch sử!`
      );
    }

    if (remainingOrders.length === 0) {
      if (archivedRecords.length > 0) {
        setOrders([]);
        setSelectedOrder(null);
        return { handled: true, remainingOrders: [] };
      }
      return { handled: false, remainingOrders: [] };
    }

    // 2. Nếu đã qua giờ làm việc (>= 22:00 hoặc < 08:00) và toàn bộ đơn còn lại đã xong/hủy -> tự chốt ngày
    if (withinHours) {
      return { handled: false, remainingOrders };
    }

    const hasRemainingActiveOrders = remainingOrders.some(
      (o) =>
        o.status === ORDER_STATUSES.PENDING ||
        o.status === ORDER_STATUSES.PREPARING
    );

    if (hasRemainingActiveOrders) {
      return { handled: false, remainingOrders };
    }

    const record = archiveWorkday(
      remainingOrders,
      `Tự động chốt ngày sau khi hết giờ làm việc (${getWorkingHoursText()}) và hoàn tất toàn bộ đơn đã nhận`
    );
    setOrders([]);
    setSelectedOrder(null);
    setShowCloseDayModal(false);
    setHistoryCount(getKitchenHistory().length);
    setToast(`Đã hết giờ làm & hoàn tất mọi đơn — Tự động chốt ngày (${record.id}) vào Lịch sử!`);
    return { handled: true, remainingOrders: [] };
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const latest = await getKitchenOrders();
      const { handled, remainingOrders } = tryAutoCloseWorkday(latest);
      notifyIfNewPendingOrder(remainingOrders);
      if (!handled) {
        setOrders(remainingOrders);
        setHistoryCount(getKitchenHistory().length);
        setSelectedOrder((prev) =>
          prev ? remainingOrders.find((o) => o.id === prev.id) || null : null
        );
      }
    } catch (err) {
      setError(err?.message || 'Không thể tải danh sách đơn hàng tại bếp.');
    } finally {
      setLoading(false);
    }
  }, [tryAutoCloseWorkday, notifyIfNewPendingOrder]);

  const refreshOrdersSilently = useCallback(async () => {
    try {
      const latest = await getKitchenOrders();
      const { handled, remainingOrders } = tryAutoCloseWorkday(latest);
      notifyIfNewPendingOrder(remainingOrders);
      if (!handled) {
        setOrders(remainingOrders);
        setHistoryCount(getKitchenHistory().length);
        setSelectedOrder((prev) =>
          prev ? remainingOrders.find((o) => o.id === prev.id) || null : null
        );
      }
    } catch {
      // Bỏ qua lỗi làm mới nền
    }
  }, [tryAutoCloseWorkday, notifyIfNewPendingOrder]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Kiểm tra mốc qua giờ làm việc / sang ngày mới mỗi 10 giây
  useEffect(() => {
    const timer = setInterval(() => {
      const { handled, remainingOrders } = tryAutoCloseWorkday(orders);
      if (!handled && remainingOrders.length !== orders.length) {
        setOrders(remainingOrders);
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [orders, tryAutoCloseWorkday]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Tự động cập nhật nếu có đơn mới được đặt từ tab Khách hàng
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === ORDERS_STORAGE_KEY) {
        loadOrders();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [loadOrders]);

  // Đăng ký WebSocket realtime cho Màn hình Bếp khi chạy Backend thật
  useEffect(() => {
    if (USE_MOCK) return undefined;

    return subscribeKitchenUpdates((payload) => {
      if (payload?.event === 'OrderCreated' || payload?.event === 'OrderStatusChanged') {
        refreshOrdersSilently();
      }
    });
  }, [refreshOrdersSilently]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const updated = await changeKitchenOrderStatus(orderId, nextStatus);
      if (!updated) return;

      const nextOrders = orders.map((order) =>
        order.id === updated.id ? updated : order
      );

      // Nếu đã qua giờ làm hoặc sang ngày mới -> tự động tách/chốt vào Lịch sử
      const { handled, remainingOrders } = tryAutoCloseWorkday(nextOrders);
      if (!handled) {
        setOrders(remainingOrders);
        setSelectedOrder((prev) =>
          prev?.id === updated.id
            ? remainingOrders.find((o) => o.id === updated.id) || null
            : prev
        );

        const statusLabel = STATUS_META[nextStatus]?.label || nextStatus;
        setToast(`Đã chuyển đơn ${updated.id} sang "${statusLabel}"`);
      }
    } catch (err) {
      setToast(err?.message || 'Không thể cập nhật trạng thái đơn hàng.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmCloseDay = async () => {
    try {
      const record = await archiveWorkdayAsync(orders, dayNote);
      setOrders([]);
      setSelectedOrder(null);
      setDayNote('');
      setShowCloseDayModal(false);
      const updatedHistory = await fetchKitchenHistory().catch(() => getKitchenHistory());
      setHistoryCount(updatedHistory.length);
      setToast(`Đã chốt ngày (${record.id}) và lưu vào Lịch sử!`);
    } catch (err) {
      setToast(err?.message || 'Không thể chốt ngày làm việc.');
    }
  };

  const renderOrderActions = (order, compact = true) => {
    const btnSize = compact ? 'sm' : 'md';
    const isBusy = updatingId === order.id;
    const compactBtnStyle = compact
      ? { flex: 1, padding: '0.4rem 0.55rem', fontSize: '0.78rem', whiteSpace: 'nowrap' }
      : {};

    if (order.status === ORDER_STATUSES.PENDING) {
      return (
        <>
          <Button
            variant="accent"
            size={btnSize}
            disabled={isBusy}
            style={compactBtnStyle}
            icon={<Flame size={14} />}
            onClick={() => handleStatusChange(order.id, ORDER_STATUSES.PREPARING)}
          >
            Nhận nấu
          </Button>
          <Button
            variant="danger"
            size={btnSize}
            disabled={isBusy}
            style={compact ? { padding: '0.4rem 0.65rem', fontSize: '0.78rem', whiteSpace: 'nowrap' } : {}}
            icon={<XCircle size={14} />}
            onClick={() => handleStatusChange(order.id, ORDER_STATUSES.CANCELLED)}
          >
            Hủy
          </Button>
        </>
      );
    }

    if (order.status === ORDER_STATUSES.PREPARING) {
      return (
        <>
          <Button
            variant="primary"
            size={btnSize}
            disabled={isBusy}
            style={{
              ...compactBtnStyle,
              backgroundColor: 'var(--status-ready)'
            }}
            icon={<CheckCircle2 size={14} />}
            onClick={() => handleStatusChange(order.id, ORDER_STATUSES.READY)}
          >
            Hoàn thành
          </Button>
          <Button
            variant="danger"
            size={btnSize}
            disabled={isBusy}
            style={compact ? { padding: '0.4rem 0.65rem', fontSize: '0.78rem', whiteSpace: 'nowrap' } : {}}
            icon={<XCircle size={14} />}
            onClick={() => handleStatusChange(order.id, ORDER_STATUSES.CANCELLED)}
          >
            Hủy
          </Button>
        </>
      );
    }

    return null;
  };

  const renderQuickAction = (order) => {
    const isBusy = updatingId === order.id;

    if (order.status === ORDER_STATUSES.PENDING) {
      return {
        label: 'Nhận',
        icon: <Flame size={12} />,
        bgColor: 'var(--accent)',
        disabled: isBusy,
        title: 'Nhận nấu ngay',
        onClick: () => handleStatusChange(order.id, ORDER_STATUSES.PREPARING)
      };
    }

    if (order.status === ORDER_STATUSES.PREPARING) {
      return {
        label: 'Xong',
        icon: <CheckCircle2 size={12} />,
        bgColor: 'var(--status-ready)',
        disabled: isBusy,
        title: 'Đánh dấu hoàn thành',
        onClick: () => handleStatusChange(order.id, ORDER_STATUSES.READY)
      };
    }

    return null;
  };

  const filteredOrders = orders.filter((order) => {
    return (
      matchesSearch(order.id, searchQuery) ||
      matchesSearch(order.customer?.name, searchQuery) ||
      matchesSearch(order.customer?.phone, searchQuery) ||
      matchesSearch(order.tableNumber, searchQuery)
    );
  });

  const groupedOrders = {
    [ORDER_STATUSES.PENDING]: filteredOrders.filter(
      (o) => o.status === ORDER_STATUSES.PENDING
    ),
    [ORDER_STATUSES.PREPARING]: filteredOrders.filter(
      (o) => o.status === ORDER_STATUSES.PREPARING
    ),
    [ORDER_STATUSES.READY]: filteredOrders.filter(
      (o) => o.status === ORDER_STATUSES.READY
    ),
    [ORDER_STATUSES.CANCELLED]: filteredOrders.filter(
      (o) => o.status === ORDER_STATUSES.CANCELLED
    )
  };

  const counts = {
    Pending: groupedOrders[ORDER_STATUSES.PENDING].length,
    Preparing: groupedOrders[ORDER_STATUSES.PREPARING].length,
    Ready: groupedOrders[ORDER_STATUSES.READY].length,
    Cancelled: groupedOrders[ORDER_STATUSES.CANCELLED].length
  };

  const todayReadyRevenue = calculateCompletedRevenue(orders);
  const unfinishedCount = orders.filter(
    (o) =>
      o.status === ORDER_STATUSES.PENDING ||
      o.status === ORDER_STATUSES.PREPARING
  ).length;

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      <KitchenHeader
        counts={counts}
        totalOrders={orders.length}
        historyCount={historyCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={loadOrders}
        onOpenCloseDay={() => setShowCloseDayModal(true)}
        onOpenSheetsModal={() => setShowSheetsModal(true)}
        onOpenQrModal={() => setShowQrModal(true)}
        sheetsEnabled={sheetsEnabled}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Thông báo trạng thái sau giờ làm việc (22:00) */}
      {!isWorkingHours && (
        <div
          className="fade-in"
          style={{
            backgroundColor: 'rgba(217, 119, 6, 0.1)',
            border: '1.5px solid var(--status-pending)',
            borderRadius: 'var(--radius-md)',
            padding: '0.9rem 1.2rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.7rem',
            fontSize: '0.9rem',
            color: 'var(--primary)'
          }}
        >
          <Clock size={19} color="var(--status-pending)" style={{ flexShrink: 0 }} />
          <div>
            {unfinishedCount > 0 ? (
              <>
                <strong>Đã qua giờ làm việc ({getWorkingHoursText()}):</strong> Hệ thống đã ngưng nhận đơn mới. Bếp đang hoàn tất nốt{' '}
                <strong style={{ color: 'var(--accent)' }}>{unfinishedCount} đơn</strong> đã nhận — sau khi xong hết sẽ <strong>tự động chốt ngày & lưu vào Lịch sử</strong>.
              </>
            ) : (
              <>
                <strong>Đã qua giờ làm việc ({getWorkingHoursText()}):</strong> Bếp tạm ngưng nhận đơn mới cho đến 08:00 sáng hôm sau.
              </>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <Loading text="Đang tải danh sách đơn hàng tại bếp..." />
      ) : error ? (
        <ErrorState
          title="Không thể tải dữ liệu bếp"
          message={error}
          onRetry={loadOrders}
        />
      ) : (
        <div className="kitchen-columns-grid">
          {COLUMNS.map((col) => (
            <OrderColumn
              key={col.key}
              title={col.title}
              statusKey={col.key}
              color={col.color}
              badgeBg={col.badgeBg}
              orders={groupedOrders[col.key]}
              emptyText={col.emptyText}
              onViewDetail={setSelectedOrder}
              renderActions={(order) => renderOrderActions(order, true)}
              renderQuickAction={renderQuickAction}
            />
          ))}
        </div>
      )}

      {/* Modal chi tiết đơn */}
      <OrderDetail
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        actions={selectedOrder ? renderOrderActions(selectedOrder, false) : null}
      />

      {/* Modal xác nhận Chốt ngày làm việc & lưu vào Lịch sử */}
      {showCloseDayModal && (
        <div
          onClick={() => setShowCloseDayModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(1, 50, 48, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1050
          }}
        >
          <div
            className="fade-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--white)',
              borderRadius: 'var(--radius-lg)',
              width: '100%',
              maxWidth: '480px',
              padding: '1.5rem',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--border)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <CalendarCheck size={24} color="var(--status-ready)" />
              <h2 style={{ color: 'var(--primary)', fontSize: '1.3rem', fontWeight: '800' }}>
                Chốt Ngày Làm Việc & Lưu Lịch Sử
              </h2>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem', lineHeight: '1.5' }}>
              Toàn bộ <strong>{orders.length} đơn hàng</strong> hiện tại sẽ được tổng kết, lưu vào trang <strong>Lịch sử bếp</strong> và làm trống bảng điều phối cho ngày làm việc tiếp theo.
            </p>

            {/* Tóm tắt nhanh ngày làm việc */}
            <div
              style={{
                backgroundColor: 'var(--background)',
                borderRadius: 'var(--radius-md)',
                padding: '0.9rem 1rem',
                marginBottom: '1rem',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.5rem',
                fontSize: '0.88rem'
              }}
            >
              <div>Tổng đơn: <strong>{orders.length}</strong></div>
              <div>Hoàn thành: <strong style={{ color: 'var(--status-ready)' }}>{counts.Ready}</strong></div>
              <div>Đã hủy: <strong style={{ color: 'var(--status-cancelled)' }}>{counts.Cancelled}</strong></div>
              <div>Doanh thu: <strong style={{ color: 'var(--accent)' }}>{formatCurrency(todayReadyRevenue)}</strong></div>
            </div>

            {unfinishedCount > 0 && (
              <div
                style={{
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  border: '1.5px solid var(--status-cancelled)',
                  color: 'var(--status-cancelled)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 0.9rem',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                  lineHeight: '1.45'
                }}
              >
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  Không thể chốt ngày! Vẫn còn <strong>{unfinishedCount} đơn</strong> đang ở trạng thái <strong>Đơn mới</strong> hoặc <strong>Đang chế biến</strong>. Vui lòng hoàn thành hoặc hủy toàn bộ trước khi chốt ngày.
                </span>
              </div>
            )}

            {unfinishedCount === 0 && (
              <div style={{ marginBottom: '1.25rem' }}>
                <label
                  htmlFor="workday-note"
                  style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.35rem' }}
                >
                  Ghi chú cuối ngày (tùy chọn)
                </label>
                <input
                  id="workday-note"
                  type="text"
                  value={dayNote}
                  onChange={(e) => setDayNote(e.target.value)}
                  placeholder="VD: Ca tối cuối tuần đông khách..."
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1.5px solid var(--border)',
                    outline: 'none',
                    fontSize: '0.9rem'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <Button variant="outline" size="md" onClick={() => setShowCloseDayModal(false)}>
                Đóng
              </Button>
              {unfinishedCount === 0 && (
                <Button
                  variant="primary"
                  size="md"
                  style={{ backgroundColor: 'var(--status-ready)' }}
                  icon={<CalendarCheck size={16} />}
                  onClick={handleConfirmCloseDay}
                >
                  Xác nhận chốt ngày
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Xuất Excel (.xlsx) & Tự động đồng bộ Google Sheets */}
      <SheetsSyncModal
        isOpen={showSheetsModal}
        onClose={() => setShowSheetsModal(false)}
        orders={orders}
        onToast={setToast}
        onConfigSaved={(cfg) => setSheetsEnabled(Boolean(cfg?.enabled && cfg?.webhookUrl))}
      />

      {/* Modal sinh & in mã QR từng bàn */}
      <TableQrModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />

      {toast && (
        <div
          className="fade-in"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: 'var(--primary)',
            color: 'var(--white)',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            borderLeft: '4px solid var(--accent)',
            fontSize: '0.925rem',
            fontWeight: '600',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          <span>✓ {toast}</span>
          {toast.includes('Lịch sử') && (
            <Link
              to="/kitchen/history"
              style={{
                color: 'var(--accent)',
                textDecoration: 'underline',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <History size={14} /> Xem ngay
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
