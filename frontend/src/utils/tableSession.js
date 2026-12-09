const TABLE_SESSION_KEY = 'bep_tay_bac_qr_table';
const TABLE_CHANGE_EVENT = 'bep-table-session-change';

function normalizeTableLabel(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  if (/^\d{1,2}$/.test(cleaned)) {
    return `Bàn ${cleaned.padStart(2, '0')}`;
  }
  return cleaned;
}

export function getScannedTable() {
  try {
    return sessionStorage.getItem(TABLE_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function setScannedTable(rawTable) {
  const formatted = normalizeTableLabel(rawTable);
  if (!formatted) return '';
  try {
    sessionStorage.setItem(TABLE_SESSION_KEY, formatted);
  } catch {
    // Bỏ qua lỗi sessionStorage
  }
  window.dispatchEvent(new Event(TABLE_CHANGE_EVENT));
  return formatted;
}

export function clearScannedTable() {
  try {
    sessionStorage.removeItem(TABLE_SESSION_KEY);
  } catch {
    // Bỏ qua lỗi sessionStorage
  }
  window.dispatchEvent(new Event(TABLE_CHANGE_EVENT));
}

export function captureTableFromSearch(search = '') {
  if (!search) return getScannedTable();
  const params = new URLSearchParams(search);
  const raw = params.get('table') || params.get('ban');
  if (raw && raw.trim()) {
    return setScannedTable(raw);
  }
  return getScannedTable();
}

export function subscribeTableSession(callback) {
  window.addEventListener(TABLE_CHANGE_EVENT, callback);
  return () => window.removeEventListener(TABLE_CHANGE_EVENT, callback);
}
