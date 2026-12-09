import {
  ORDER_STATUSES,
  clearActiveOrders,
  setActiveOrders
} from './orderService';
import { apiRequest, USE_MOCK } from './api';

export const KITCHEN_HISTORY_STORAGE_KEY = 'velora_dine_kitchen_history';

export function getLocalDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function buildRecordForOrders(orders, targetDate, existingRecords, note) {
  const readyOrders = orders.filter((o) => o.status === ORDER_STATUSES.READY);
  const cancelledOrders = orders.filter(
    (o) => o.status === ORDER_STATUSES.CANCELLED
  );
  const unfinishedOrders = orders.filter(
    (o) =>
      o.status === ORDER_STATUSES.PENDING ||
      o.status === ORDER_STATUSES.PREPARING
  );

  const revenue = calculateCompletedRevenue(orders);

  const dateCode = `${targetDate.getFullYear()}${String(
    targetDate.getMonth() + 1
  ).padStart(2, '0')}${String(targetDate.getDate()).padStart(2, '0')}`;
  const sameDayCount = existingRecords.filter((r) =>
    String(r.id).startsWith(`CA-${dateCode}`)
  ).length;

  return {
    id: `CA-${dateCode}-${String(sameDayCount + 1).padStart(2, '0')}`,
    dateLabel: targetDate.toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }),
    closedAt: new Date().toISOString(),
    note: String(note || '').trim(),
    summary: {
      totalOrders: orders.length,
      readyCount: readyOrders.length,
      cancelledCount: cancelledOrders.length,
      unfinishedCount: unfinishedOrders.length,
      revenue
    },
    orders
  };
}

function readHistory() {
  try {
    const raw = localStorage.getItem(KITCHEN_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(records) {
  try {
    localStorage.setItem(KITCHEN_HISTORY_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Bỏ qua lỗi quota localStorage
  }
}

// Tính chính xác tổng doanh thu CHỈ từ các sản phẩm thuộc đơn Đã hoàn thành (Ready)
export function calculateCompletedRevenue(orders = []) {
  if (!Array.isArray(orders)) return 0;
  return orders
    .filter((o) => o && o.status === ORDER_STATUSES.READY)
    .reduce((sum, order) => {
      if (Array.isArray(order.items) && order.items.length > 0) {
        const itemsTotal = order.items.reduce(
          (itemSum, item) =>
            itemSum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
          0
        );
        return sum + itemsTotal;
      }
      return sum + (Number(order.total) || 0);
    }, 0);
}

export function getKitchenHistory() {
  return readHistory();
}

export function archiveWorkday(orders = [], note = '') {
  if (!Array.isArray(orders) || orders.length === 0) {
    throw new Error('Hiện không có đơn hàng nào để chốt ngày.');
  }

  const now = new Date();
  const existing = readHistory();

  const unfinishedOrders = orders.filter(
    (o) =>
      o.status === ORDER_STATUSES.PENDING ||
      o.status === ORDER_STATUSES.PREPARING
  );

  if (unfinishedOrders.length > 0) {
    throw new Error(
      `Không thể chốt ngày khi vẫn còn ${unfinishedOrders.length} đơn đang chờ xử lý hoặc đang chế biến. Vui lòng hoàn thành hoặc hủy hết các đơn này trước.`
    );
  }

  const record = buildRecordForOrders(orders, now, existing, note);
  saveHistory([record, ...existing]);
  clearActiveOrders();

  return record;
}

/**
 * Tự động tách và lưu vào Lịch sử toàn bộ đơn đã hoàn thành/hủy của các ngày trước hôm nay,
 * đảm bảo đơn hôm qua không bao giờ bị lẫn với đơn ngày mới.
 */
export function archivePastDayOrders(orders = []) {
  if (!Array.isArray(orders) || orders.length === 0) {
    return { archivedRecords: [], remainingOrders: [] };
  }

  const todayKey = getLocalDateKey(new Date());
  const pastFinishedByDay = new Map();
  const remainingOrders = [];

  orders.forEach((order) => {
    const orderKey = getLocalDateKey(order?.createdAt);
    const isPastDay = Boolean(orderKey) && orderKey < todayKey;
    const isFinished =
      order?.status === ORDER_STATUSES.READY ||
      order?.status === ORDER_STATUSES.CANCELLED;

    if (isPastDay && isFinished) {
      const list = pastFinishedByDay.get(orderKey) || [];
      list.push(order);
      pastFinishedByDay.set(orderKey, list);
    } else {
      remainingOrders.push(order);
    }
  });

  if (pastFinishedByDay.size === 0) {
    return { archivedRecords: [], remainingOrders: orders };
  }

  let history = readHistory();
  const archivedRecords = [];
  const sortedKeys = Array.from(pastFinishedByDay.keys()).sort();

  sortedKeys.forEach((dayKey) => {
    const dayOrders = pastFinishedByDay.get(dayKey) || [];
    const [y, m, d] = dayKey.split('-').map(Number);
    const dayDate = new Date(y, (m || 1) - 1, d || 1, 22, 0, 0);
    const record = buildRecordForOrders(
      dayOrders,
      dayDate,
      history,
      'Tự động lưu lịch sử khi sang ngày mới (tách riêng khỏi đơn hôm nay)'
    );
    history = [record, ...history];
    archivedRecords.push(record);
  });

  saveHistory(history);
  setActiveOrders(remainingOrders);

  return { archivedRecords, remainingOrders };
}

export function deleteHistoryRecord(id) {
  const existing = readHistory();
  const next = existing.filter((r) => r.id !== id);
  saveHistory(next);
  return next;
}

/**
 * Lấy danh sách lịch sử chốt ngày (từ PostgreSQL khi chạy Backend thật, hoặc localStorage khi chạy Mock).
 */
export async function fetchKitchenHistory() {
  if (USE_MOCK) {
    return readHistory();
  }
  const data = await apiRequest('/workdays', { method: 'GET' });
  return Array.isArray(data) ? data : [];
}

/**
 * Chốt ngày làm việc và lưu vào PostgreSQL (Backend thật) hoặc localStorage (Mock).
 */
export async function archiveWorkdayAsync(orders = [], note = '') {
  if (USE_MOCK) {
    return archiveWorkday(orders, note);
  }
  return await apiRequest('/workdays/close', {
    method: 'POST',
    body: JSON.stringify({ note: String(note || '').trim() })
  });
}

/**
 * Xóa 1 bản ghi lịch sử khỏi PostgreSQL (Backend thật) hoặc localStorage (Mock).
 */
export async function deleteHistoryRecordAsync(id) {
  if (USE_MOCK) {
    return deleteHistoryRecord(id);
  }
  await apiRequest(`/workdays/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return await fetchKitchenHistory();
}
