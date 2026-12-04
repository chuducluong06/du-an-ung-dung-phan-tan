/**
 * Chuẩn hóa chuỗi tiếng Việt thành không dấu, chữ thường để tìm kiếm nhanh.
 */
export function normalizeVietnamese(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

/**
 * Kiểm tra chuỗi đích có chứa từ khóa tìm kiếm (hỗ trợ tiếng Việt không dấu).
 */
export function matchesSearch(target, query) {
  const cleanQuery = normalizeVietnamese(query);
  if (!cleanQuery) return true;
  return normalizeVietnamese(target).includes(cleanQuery);
}
