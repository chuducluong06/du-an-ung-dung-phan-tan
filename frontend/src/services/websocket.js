import { NOTIFICATION_BASE_URL, USE_MOCK } from './api';

const RECONNECT_DELAY_MS = 3000;

/**
 * Tạo URL WebSocket đầy đủ từ cấu hình NOTIFICATION_BASE_URL (hoặc origin hiện tại khi chạy qua Nginx).
 */
export function buildWsUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = String(NOTIFICATION_BASE_URL ?? '').trim().replace(/\/$/, '');

  if (base) {
    if (base.startsWith('https://')) {
      return `wss://${base.slice('https://'.length)}${normalizedPath}`;
    }
    if (base.startsWith('http://')) {
      return `ws://${base.slice('http://'.length)}${normalizedPath}`;
    }
    if (base.startsWith('ws://') || base.startsWith('wss://')) {
      return `${base}${normalizedPath}`;
    }
  }

  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//${window.location.host}${normalizedPath}`;
}

function connectWebSocketWithReconnect(path, onMessage) {
  if (USE_MOCK || typeof WebSocket === 'undefined') {
    return () => {};
  }

  let socket = null;
  let reconnectTimer = null;
  let isDisposed = false;

  const connect = () => {
    if (isDisposed) return;

    try {
      const wsUrl = buildWsUrl(path);
      socket = new WebSocket(wsUrl);
    } catch {
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
      return;
    }

    socket.onmessage = (event) => {
      if (isDisposed || !onMessage) return;
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch {
        // Bỏ qua thông điệp không phải JSON hợp lệ
      }
    };

    socket.onclose = () => {
      if (isDisposed) return;
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
    };

    socket.onerror = () => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  };

  connect();

  return () => {
    isDisposed = true;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      socket.close();
    }
  };
}

/**
 * Đăng ký nhận cập nhật trạng thái realtime cho 1 đơn hàng cụ thể.
 */
export function subscribeOrderUpdates(orderId, onMessage) {
  if (!orderId) return () => {};
  const normalizedId = String(orderId).trim().toUpperCase();
  return connectWebSocketWithReconnect(
    `/ws/orders/${encodeURIComponent(normalizedId)}`,
    onMessage
  );
}

/**
 * Đăng ký nhận thông báo đơn mới và đổi trạng thái realtime cho Màn hình Bếp.
 */
export function subscribeKitchenUpdates(onMessage) {
  return connectWebSocketWithReconnect('/ws/kitchen', onMessage);
}
