import {
  getKitchenAuthToken,
  clearKitchenAuthSession
} from './kitchenAuthService';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';

export const NOTIFICATION_BASE_URL =
  import.meta.env.VITE_NOTIFICATION_BASE_URL ?? 'http://localhost:5001';

// Mặc định dùng dữ liệu giả lập trong Tuần 2; sang Tuần 4 đặt VITE_USE_MOCK=false để nối Backend C# .NET 10
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export function simulateDelay(ms = 150) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL.replace(/\/$/, '')}${endpoint}`;
  const kitchenToken = !USE_MOCK ? getKitchenAuthToken() : '';

  const headers = {
    'Content-Type': 'application/json',
    ...(kitchenToken ? { Authorization: `Bearer ${kitchenToken}` } : {}),
    ...(options.headers || {})
  };

  const config = {
    ...options,
    headers
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    // Tự động khóa lại Màn hình Bếp nếu token phiên hết hạn hoặc không hợp lệ
    if (response.status === 401 && payload?.code === 'KITCHEN_UNAUTHORIZED') {
      clearKitchenAuthSession();
    }

    const message =
      payload?.message ||
      payload?.detail ||
      payload?.title ||
      `Yêu cầu thất bại (Mã lỗi ${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    error.code = payload?.code;
    throw error;
  }

  return payload;
}
