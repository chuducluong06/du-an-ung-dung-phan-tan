export const KITCHEN_OPEN_HOUR = 8;   // 08:00
export const KITCHEN_CLOSE_HOUR = 22; // 22:00

export function isWithinWorkingHours(date = new Date()) {
  const hour = date.getHours();
  return hour >= KITCHEN_OPEN_HOUR && hour < KITCHEN_CLOSE_HOUR;
}

export function getWorkingHoursText() {
  const openStr = `${String(KITCHEN_OPEN_HOUR).padStart(2, '0')}:00`;
  const closeStr = `${String(KITCHEN_CLOSE_HOUR).padStart(2, '0')}:00`;
  return `${openStr} – ${closeStr}`;
}

export function getAfterHoursMessage(date = new Date()) {
  const hour = date.getHours();
  if (hour < KITCHEN_OPEN_HOUR) {
    return `Chưa đến giờ làm việc (Bếp mở cửa lúc ${String(KITCHEN_OPEN_HOUR).padStart(2, '0')}:00 – ${String(KITCHEN_CLOSE_HOUR).padStart(2, '0')}:00).`;
  }
  return `Đã hết giờ làm việc (Bếp phục vụ từ ${getWorkingHoursText()}).`;
}
