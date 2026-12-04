/**
 * BẾP TÂY BẮC — GOOGLE APPS SCRIPT TỰ ĐỘNG ĐỒNG BỘ ĐƠN HÀNG & DOANH THU
 * ----------------------------------------------------------------------
 * Cách cài đặt / cập nhật:
 * 1. Mở Google Sheets -> Extensions (Tiện ích mở rộng) -> Apps Script
 * 2. Dán đè toàn bộ code này vào Mã.gs / Code.gs và bấm Lưu (Ctrl+S)
 * 3. Bấm Triển khai (Deploy) -> Quản lý các bản triển khai -> Bấm hình bút chì -> Phiên bản mới -> Triển khai
 *    (Hoặc Tạo bản triển khai mới -> Ứng dụng web -> Người có quyền truy cập: Bất kỳ ai)
 */

var SHEET_DON_HANG = 'DonHang';
var SHEET_DOANH_THU = 'DoanhThu';

// Các cột thuộc thông tin chung của 1 đơn hàng (sẽ được gộp dọc nếu đơn có nhiều món)
var ORDER_LEVEL_COLS = [1, 2, 3, 4, 5, 6, 7, 13, 14, 15];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏔️ Bếp Tây Bắc')
    .addItem('Khởi tạo / Chuẩn hóa DonHang & DoanhThu', 'khoiTaoCauTrucSheet')
    .addItem('Gộp đẹp các đơn nhiều món hiện có', 'gopCacDonHienCo')
    .addItem('Tính lại doanh thu', 'capNhatBaoCaoDoanhThu')
    .addToUi();
}

function doGet() {
  khoiTaoCauTrucSheet();
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: 'Bep Tay Bac Google Sheets Sync',
      timestamp: new Date().toISOString()
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    khoiTaoCauTrucSheet();

    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);
    var action = String(payload.action || 'order').toLowerCase();

    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'Kết nối Google Sheets thành công!' });
    }

    if (action === 'sync_batch' && Array.isArray(payload.orders)) {
      var syncedCount = 0;
      for (var i = 0; i < payload.orders.length; i++) {
        upsertOrderRows(payload.orders[i]);
        syncedCount++;
      }
      capNhatBaoCaoDoanhThu();
      return jsonResponse({ ok: true, synced: syncedCount });
    }

    if (payload.order) {
      var insertedNew = upsertOrderRows(payload.order);
      capNhatBaoCaoDoanhThu();
      return jsonResponse({
        ok: true,
        orderId: payload.order.id || '',
        insertedNew: insertedNew
      });
    }

    return jsonResponse({ ok: false, message: 'Payload không có dữ liệu đơn hàng.' });
  } catch (err) {
    return jsonResponse({ ok: false, message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function khoiTaoCauTrucSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Tab DonHang
  var donSheet = ss.getSheetByName(SHEET_DON_HANG) || ss.insertSheet(SHEET_DON_HANG);
  if (donSheet.getLastRow() === 0) {
    donSheet
      .getRange(1, 1, 1, 15)
      .setValues([[
        'Thời gian',
        'Mã đơn',
        'Khách hàng',
        'Số điện thoại',
        'Hình thức',
        'Số bàn',
        'Thanh toán',
        'Mã món',
        'Tên món',
        'Số lượng',
        'Đơn giá',
        'Thành tiền',
        'Tổng đơn',
        'Trạng thái',
        'Ghi chú'
      ]]);
    formatHeaderRow(donSheet, 15);
    donSheet.setFrozenRows(1);
  }

  // 2. Tab DoanhThu
  var dtSheet = ss.getSheetByName(SHEET_DOANH_THU) || ss.insertSheet(SHEET_DOANH_THU);
  if (dtSheet.getLastRow() === 0) {
    dtSheet.getRange(1, 1, 1, 2).setValues([['Chỉ số', 'Giá trị']]);
    formatHeaderRow(dtSheet, 2);
    dtSheet.getRange(2, 1, 5, 2).setValues([
      ['Tổng số đơn hàng', 0],
      ['Đơn hoàn thành (Ready)', 0],
      ['Đơn đã hủy (Cancelled)', 0],
      ['Tổng doanh thu hoàn thành (VNĐ)', 0],
      ['Cập nhật lần cuối', '']
    ]);
    dtSheet.getRange(5, 2).setNumberFormat('#,##0');
    dtSheet.autoResizeColumns(1, 2);
  }
}

function formatHeaderRow(sheet, colCount) {
  sheet
    .getRange(1, 1, 1, colCount)
    .setBackground('#013230')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
}

function formatOrderBlock(donSheet, startRow, rowCount, orderIndex) {
  var blockRange = donSheet.getRange(startRow, 1, rowCount, 15);
  var bgColor = orderIndex % 2 === 0 ? '#FFFFFF' : '#F8F4EC';

  blockRange
    .setBackground(bgColor)
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, false, false, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);

  donSheet.getRange(startRow, 11, rowCount, 3).setNumberFormat('#,##0');
  donSheet.getRange(startRow, 2, 1, 1).setFontWeight('bold');
  donSheet.getRange(startRow, 13, 1, 1).setFontWeight('bold');

  if (rowCount > 1) {
    for (var c = 0; c < ORDER_LEVEL_COLS.length; c++) {
      donSheet.getRange(startRow, ORDER_LEVEL_COLS[c], rowCount, 1).mergeVertically();
    }
  }
}

function countDistinctOrders(donSheet) {
  var lastRow = donSheet.getLastRow();
  if (lastRow <= 1) return 0;
  var codes = donSheet.getRange(2, 2, lastRow - 1, 1).getValues();
  var seen = {};
  var count = 0;
  for (var i = 0; i < codes.length; i++) {
    var code = String(codes[i][0] || '').trim();
    if (code && !seen[code]) {
      seen[code] = true;
      count++;
    }
  }
  return count;
}

function upsertOrderRows(order) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG);
  var orderId = String(order.id || '').trim();
  if (!orderId) return false;

  var lastRow = donSheet.getLastRow();
  var existingRows = [];
  if (lastRow > 1) {
    var codes = donSheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var r = 0; r < codes.length; r++) {
      if (String(codes[r][0] || '').trim() === orderId) {
        existingRows.push(r + 2);
      }
    }
  }

  var statusVi = mapStatusLabel(order.status);

  if (existingRows.length > 0) {
    for (var i = 0; i < existingRows.length; i++) {
      donSheet.getRange(existingRows[i], 14).setValue(statusVi);
    }
    return false;
  }

  var items = Array.isArray(order.items) && order.items.length > 0 ? order.items : [];
  if (items.length === 0) return false;

  var timeLabel = formatDateTime(order.createdAt);
  var diningLabel = order.diningType === 'takeaway' ? 'Mang về' : 'Ăn tại quán';
  var tableLabel = order.diningType === 'takeaway' ? '-' : (order.tableNumber || '');
  var paymentLabel = mapPaymentLabel(order.paymentMethod);
  var customerName = order.customer && order.customer.name ? order.customer.name : '';
  var customerPhone = order.customer && order.customer.phone ? "'" + String(order.customer.phone) : '';
  var orderTotal = Number(order.total) || 0;
  var note = order.note || '';

  var rowsToAppend = [];
  for (var j = 0; j < items.length; j++) {
    var item = items[j];
    var qty = Number(item.quantity) || 1;
    var price = Number(item.price) || 0;
    var isFirst = j === 0;
    rowsToAppend.push([
      isFirst ? timeLabel : '',
      isFirst ? orderId : '',
      isFirst ? customerName : '',
      isFirst ? customerPhone : '',
      isFirst ? diningLabel : '',
      isFirst ? tableLabel : '',
      isFirst ? paymentLabel : '',
      item.menu_item_id || item.id || '',
      item.name || '',
      qty,
      price,
      qty * price,
      isFirst ? orderTotal : '',
      isFirst ? statusVi : '',
      isFirst ? note : ''
    ]);
  }

  var orderIndex = countDistinctOrders(donSheet);
  var startRow = donSheet.getLastRow() + 1;
  donSheet.getRange(startRow, 1, rowsToAppend.length, 15).setValues(rowsToAppend);
  formatOrderBlock(donSheet, startRow, rowsToAppend.length, orderIndex);

  return true;
}

function gopCacDonHienCo() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG);
  if (!donSheet || donSheet.getLastRow() <= 1) return;

  var lastRow = donSheet.getLastRow();
  var dataRange = donSheet.getRange(2, 1, lastRow - 1, 15);
  dataRange.breakApart();
  var rows = dataRange.getValues();

  var startIdx = 0;
  var orderIdx = 0;
  while (startIdx < rows.length) {
    var code = String(rows[startIdx][1] || '').trim();
    var endIdx = startIdx;
    while (endIdx + 1 < rows.length) {
      var nextCode = String(rows[endIdx + 1][1] || '').trim();
      if (nextCode === code || nextCode === '') {
        for (var c = 0; c < ORDER_LEVEL_COLS.length; c++) {
          donSheet.getRange(endIdx + 3, ORDER_LEVEL_COLS[c]).setValue('');
        }
        endIdx++;
      } else {
        break;
      }
    }
    formatOrderBlock(donSheet, startIdx + 2, endIdx - startIdx + 1, orderIdx);
    orderIdx++;
    startIdx = endIdx + 1;
  }

  capNhatBaoCaoDoanhThu();
}

function capNhatBaoCaoDoanhThu() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG);
  var dtSheet = ss.getSheetByName(SHEET_DOANH_THU);
  if (!donSheet || !dtSheet) return;

  var lastRow = donSheet.getLastRow();
  var orderStatusByCode = {};
  var readyRevenue = 0;

  if (lastRow > 1) {
    var rows = donSheet.getRange(2, 1, lastRow - 1, 14).getValues();
    var activeCode = '';
    var activeStatus = '';

    for (var i = 0; i < rows.length; i++) {
      var rowCode = String(rows[i][1] || '').trim();
      var rowStatus = String(rows[i][13] || '').trim();
      if (rowCode) {
        activeCode = rowCode;
        activeStatus = rowStatus;
      } else if (rowStatus) {
        activeStatus = rowStatus;
      }

      if (!activeCode) continue;
      orderStatusByCode[activeCode] = activeStatus;

      var lineAmount = Number(rows[i][11]) || 0;
      if (activeStatus === 'Hoàn thành') {
        readyRevenue += lineAmount;
      }
    }
  }

  var totalOrders = 0;
  var readyCount = 0;
  var cancelledCount = 0;

  for (var key in orderStatusByCode) {
    if (Object.prototype.hasOwnProperty.call(orderStatusByCode, key)) {
      totalOrders++;
      if (orderStatusByCode[key] === 'Hoàn thành') readyCount++;
      if (orderStatusByCode[key] === 'Đã hủy') cancelledCount++;
    }
  }

  dtSheet.getRange(2, 2, 5, 1).setValues([
    [totalOrders],
    [readyCount],
    [cancelledCount],
    [readyRevenue],
    [formatDateTime(new Date().toISOString())]
  ]);
}

function mapStatusLabel(status) {
  switch (status) {
    case 'Pending':
      return 'Đơn mới';
    case 'Preparing':
      return 'Đang nấu';
    case 'Ready':
      return 'Hoàn thành';
    case 'Cancelled':
      return 'Đã hủy';
    default:
      return String(status || 'Đơn mới');
  }
}

function mapPaymentLabel(method) {
  switch (method) {
    case 'qr':
      return 'Chuyển khoản QR';
    case 'ewallet':
      return 'Ví điện tử';
    default:
      return 'Tiền mặt';
  }
}

function formatDateTime(iso) {
  var d = iso ? new Date(iso) : new Date();
  if (isNaN(d.getTime())) d = new Date();
  return Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss');
}
