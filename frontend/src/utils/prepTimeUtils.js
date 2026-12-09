import { menuItems } from '../data/menuData';

const MENU_PREP_MAP = new Map(
  menuItems.map((m) => [Number(m.id), m.prepTime || '10-15 phút'])
);

export function parsePrepTimeRange(prepTimeStr) {
  const text = String(prepTimeStr || '');
  const nums = text.match(/\d+/g);
  if (!nums || nums.length === 0) return { min: 10, max: 15 };
  if (nums.length === 1) {
    const val = Math.max(2, Number(nums[0]) || 10);
    return { min: val, max: val + 4 };
  }
  const first = Math.max(2, Number(nums[0]) || 10);
  const second = Math.max(first, Number(nums[1]) || first + 5);
  return { min: first, max: second };
}

/**
 * Ước tính thời gian chế biến cho danh sách món trong giỏ / đơn hàng (phút).
 */
export function estimateItemsPrepMinutes(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return { min: 0, max: 0, label: '0 phút' };
  }

  let maxMin = 0;
  let maxMax = 0;
  let totalQty = 0;

  items.forEach((item) => {
    const idNum = Number(item?.menu_item_id ?? item?.id);
    const prepStr = item?.prepTime || MENU_PREP_MAP.get(idNum) || '10-15 phút';
    const range = parsePrepTimeRange(prepStr);
    if (range.min > maxMin) maxMin = range.min;
    if (range.max > maxMax) maxMax = range.max;
    totalQty += Math.max(1, Number(item?.quantity) || 1);
  });

  // Các món nấu song song; cộng thêm nhẹ nếu có nhiều phần ăn
  const extraMinutes = Math.min(10, Math.max(0, totalQty - 2) * 2);
  const min = maxMin + Math.floor(extraMinutes / 2);
  const max = maxMax + extraMinutes;

  return {
    min,
    max,
    label: min === max ? `~${min} phút` : `~${min}–${max} phút`
  };
}

/**
 * Ước tính thời gian hoàn thành (ETA) cho 1 đơn hàng cụ thể dựa trên món ăn + hàng đợi bếp.
 */
export function estimateOrderEta(order, allOrders = [], nowMs = Date.now()) {
  if (!order) return null;

  if (order.status === 'Ready') {
    return {
      done: true,
      cancelled: false,
      ordersAhead: 0,
      headline: 'Món đã hoàn thành — Sẵn sàng phục vụ!',
      subtext: 'Chúc quý khách ngon miệng tại Bếp Tây Bắc.'
    };
  }

  if (order.status === 'Cancelled') {
    return {
      done: false,
      cancelled: true,
      ordersAhead: 0,
      headline: 'Đơn hàng đã bị hủy',
      subtext: ''
    };
  }

  const base = estimateItemsPrepMinutes(order.items || []);
  const orderTimeMs = new Date(order.createdAt).getTime() || nowMs;

  // Đếm các đơn khác đang Pending / Preparing được đặt trước đơn này
  const ordersAhead = (Array.isArray(allOrders) ? allOrders : []).filter((other) => {
    if (!other || other.id === order.id) return false;
    if (other.status !== 'Pending' && other.status !== 'Preparing') return false;
    const otherMs = new Date(other.createdAt).getTime();
    return Number.isFinite(otherMs) && otherMs < orderTimeMs;
  }).length;

  const queueExtraMin = Math.min(30, ordersAhead * 4);
  const queueExtraMax = Math.min(35, ordersAhead * 5);

  const elapsedMinutes = Math.max(0, Math.floor((nowMs - orderTimeMs) / 60000));
  const remainingMin = Math.max(2, base.min + queueExtraMin - elapsedMinutes);
  const remainingMax = Math.max(remainingMin + 2, base.max + queueExtraMax - elapsedMinutes);

  const expectedAt = new Date(nowMs + remainingMax * 60000);
  const expectedTimeLabel = expectedAt.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const isAlmostDone = elapsedMinutes >= base.max + queueExtraMax;

  return {
    done: false,
    cancelled: false,
    ordersAhead,
    remainingMin,
    remainingMax,
    expectedTimeLabel,
    headline: isAlmostDone
      ? 'Sắp hoàn thành — Đầu bếp đang trình bày món'
      : `Dự kiến xong trong ~${remainingMin}–${remainingMax} phút (khoảng ${expectedTimeLabel})`,
    subtext:
      ordersAhead > 0
        ? `Hiện có ${ordersAhead} đơn đang xếp trước tại bếp • Thời gian chế biến gốc ${base.label}`
        : `Đơn của bạn đang ở vị trí ưu tiên tại bếp • Thời gian chế biến dự kiến ${base.label}`
  };
}
