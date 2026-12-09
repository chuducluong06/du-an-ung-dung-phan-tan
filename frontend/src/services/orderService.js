import { apiRequest, USE_MOCK, simulateDelay } from './api';
import { isWithinWorkingHours, getWorkingHoursText } from '../utils/kitchenHours';
import { syncSingleOrderIfEnabled } from './sheetsSyncService';

export const ORDERS_STORAGE_KEY = 'velora_dine_orders';
const ORDERS_SEEDED_KEY = 'velora_dine_orders_seeded';

export const ORDER_STATUSES = {
  PENDING: 'Pending',
  PREPARING: 'Preparing',
  READY: 'Ready',
  CANCELLED: 'Cancelled'
};

export const ALLOWED_TRANSITIONS = {
  [ORDER_STATUSES.PENDING]: [ORDER_STATUSES.PREPARING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PREPARING]: [ORDER_STATUSES.READY, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.READY]: [],
  [ORDER_STATUSES.CANCELLED]: []
};

export function canTransitionStatus(currentStatus, nextStatus) {
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

function readOrdersFromStorage() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrdersToStorage(orders) {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Bỏ qua lỗi quota localStorage
  }
}

export function generateOrderId(existingOrders = []) {
  const allOrders = [...(Array.isArray(existingOrders) ? existingOrders : [])];

  // Quét thêm cả các đơn đã chốt trong Lịch sử để không bao giờ sinh trùng mã giữa các ngày
  try {
    const rawHistory = localStorage.getItem('velora_dine_kitchen_history');
    if (rawHistory) {
      const historyRecords = JSON.parse(rawHistory);
      if (Array.isArray(historyRecords)) {
        historyRecords.forEach((rec) => {
          if (Array.isArray(rec?.orders)) {
            allOrders.push(...rec.orders);
          }
        });
      }
    }
  } catch {
    // Bỏ qua lỗi localStorage
  }

  const maxNumber = allOrders.reduce((max, order) => {
    const match = typeof order?.id === 'string' && order.id.match(/^ORD-(\d+)$/i);
    if (!match) return max;
    const num = parseInt(match[1], 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, 0);

  return `ORD-${String(maxNumber + 1).padStart(4, '0')}`;
}

export function seedOrdersIfEmpty(sampleOrders = []) {
  const existing = readOrdersFromStorage();
  if (existing.length > 0) return existing;
  try {
    if (localStorage.getItem(ORDERS_SEEDED_KEY) === 'true') {
      return [];
    }
    saveOrdersToStorage(sampleOrders);
    localStorage.setItem(ORDERS_SEEDED_KEY, 'true');
  } catch {
    return sampleOrders;
  }
  return sampleOrders;
}

export function setActiveOrders(orders = []) {
  saveOrdersToStorage(Array.isArray(orders) ? orders : []);
  try {
    localStorage.setItem(ORDERS_SEEDED_KEY, 'true');
  } catch {
    // Bỏ qua lỗi localStorage
  }
}

export function clearActiveOrders() {
  setActiveOrders([]);
}

// GET /orders
export async function getOrders() {
  if (USE_MOCK) {
    await simulateDelay(120);
    return readOrdersFromStorage();
  }
  const data = await apiRequest('/orders', { method: 'GET' });
  return Array.isArray(data) ? data : data?.items || [];
}

// GET /orders/{id}
export async function getOrder(id) {
  if (!id) return null;
  const normalized = String(id).trim().toUpperCase();

  if (USE_MOCK) {
    await simulateDelay(120);
    const orders = readOrdersFromStorage();
    return (
      orders.find((order) => String(order.id).toUpperCase() === normalized) ||
      null
    );
  }

  try {
    return await apiRequest(`/orders/${encodeURIComponent(normalized)}`, {
      method: 'GET'
    });
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

const mockIdempotencyCache = new Map();

// POST /orders
export async function createOrder({
  customer,
  items,
  note = '',
  diningType = 'dine_in',
  tableNumber = '',
  paymentMethod = 'cash',
  idempotencyKey = ''
}) {
  if (!isWithinWorkingHours()) {
    throw new Error(
      `Đã qua giờ làm việc (${getWorkingHoursText()}). Bếp tạm ngưng nhận đơn mới, chỉ xử lý nốt các đơn đã nhận trước đó.`
    );
  }
  if (!customer?.name?.trim() || !customer?.phone?.trim()) {
    throw new Error('Thiếu thông tin khách hàng.');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Giỏ hàng trống, không thể tạo đơn.');
  }

  const cleanIdemKey = String(idempotencyKey || '').trim();

  if (USE_MOCK) {
    if (cleanIdemKey && mockIdempotencyCache.has(cleanIdemKey)) {
      return mockIdempotencyCache.get(cleanIdemKey);
    }
    await simulateDelay(180);
    const existingOrders = readOrdersFromStorage();
    const normalizedItems = items.map((item) => ({
      menu_item_id: item.menu_item_id ?? item.id,
      id: item.id,
      name: item.name,
      price: Number(item.price) || 0,
      quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      category: item.category || '',
      image: item.image || ''
    }));

    const total = normalizedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const now = new Date().toISOString();
    const newOrder = {
      id: generateOrderId(existingOrders),
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim()
      },
      items: normalizedItems,
      total,
      note: note.trim(),
      diningType,
      tableNumber: tableNumber.trim(),
      paymentMethod,
      status: ORDER_STATUSES.PENDING,
      createdAt: now,
      updatedAt: now
    };

    const updatedOrders = [newOrder, ...existingOrders];
    saveOrdersToStorage(updatedOrders);
    if (cleanIdemKey) {
      mockIdempotencyCache.set(cleanIdemKey, newOrder);
    }
    syncSingleOrderIfEnabled(newOrder, 'order');
    return newOrder;
  }

  // API Contract chuẩn cho Backend C# .NET 10 Minimal API
  const payload = {
    customer: {
      name: customer.name.trim(),
      phone: customer.phone.trim()
    },
    items: items.map((item) => ({
      menu_item_id: item.menu_item_id ?? item.id,
      quantity: Math.max(1, Math.floor(Number(item.quantity) || 1))
    })),
    note: note.trim(),
    diningType,
    tableNumber: diningType === 'dine_in' ? tableNumber.trim() : '',
    paymentMethod
  };

  return await apiRequest('/orders', {
    method: 'POST',
    headers: cleanIdemKey ? { 'X-Idempotency-Key': cleanIdemKey } : {},
    body: JSON.stringify(payload)
  });
}

// PATCH /orders/{id}/status
export async function updateOrderStatus(id, nextStatus) {
  const normalized = String(id).trim().toUpperCase();

  if (USE_MOCK) {
    await simulateDelay(100);
    const orders = readOrdersFromStorage();
    let updatedOrder = null;

    const updatedOrders = orders.map((order) => {
      if (String(order.id).toUpperCase() !== normalized) return order;
      if (!canTransitionStatus(order.status, nextStatus)) {
        throw new Error(
          `Không thể chuyển trạng thái đơn ${order.id} từ "${order.status}" sang "${nextStatus}".`
        );
      }
      updatedOrder = {
        ...order,
        status: nextStatus,
        updatedAt: new Date().toISOString()
      };
      return updatedOrder;
    });

    if (updatedOrder) {
      saveOrdersToStorage(updatedOrders);
      syncSingleOrderIfEnabled(updatedOrder, 'status');
    }
    return updatedOrder;
  }

  return await apiRequest(`/orders/${encodeURIComponent(normalized)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: nextStatus })
  });
}
