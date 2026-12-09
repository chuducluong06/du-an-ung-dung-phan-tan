export const KITCHEN_LOCK_EVENT = 'bep-kitchen-lock';
const KITCHEN_SESSION_KEY = 'bep_tay_bac_kitchen_session';
const LEGACY_UNLOCK_KEY = 'bep_tay_bac_kitchen_unlocked';

export function getTodayDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function getKitchenSession() {
  try {
    const raw = sessionStorage.getItem(KITCHEN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.day !== getTodayDateKey()) {
      return null;
    }
    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getKitchenAuthToken() {
  const session = getKitchenSession();
  if (!session || session.mode === 'mock') return '';
  return typeof session.token === 'string' ? session.token : '';
}

export function isKitchenUnlockedToday(useMock = false) {
  const session = getKitchenSession();
  if (!session) return false;
  if (useMock) return true;
  return Boolean(session.token && session.mode !== 'mock');
}

export function saveKitchenSession({ token = '', day = getTodayDateKey(), expiresAt = null, mode = 'backend' }) {
  try {
    sessionStorage.setItem(
      KITCHEN_SESSION_KEY,
      JSON.stringify({ token, day, expiresAt, mode })
    );
    sessionStorage.removeItem(LEGACY_UNLOCK_KEY);
  } catch {
    // Bỏ qua lỗi sessionStorage
  }
}

export function clearKitchenAuthSession() {
  try {
    sessionStorage.removeItem(KITCHEN_SESSION_KEY);
    sessionStorage.removeItem(LEGACY_UNLOCK_KEY);
  } catch {
    // Bỏ qua lỗi sessionStorage
  }
  window.dispatchEvent(new Event(KITCHEN_LOCK_EVENT));
}
