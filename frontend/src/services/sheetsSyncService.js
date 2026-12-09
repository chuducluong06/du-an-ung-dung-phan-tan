import { apiRequest, USE_MOCK } from './api';

const SHEETS_CONFIG_KEY = 'bep_tay_bac_sheets_sync';

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * BẾP TÂY BẮC — GOOGLE APPS SCRIPT TỰ ĐỘNG ĐỒNG BỘ ĐƠN HÀNG & DOANH THU
 * Hướng dẫn: Extensions -> Apps Script -> Dán code -> Deploy -> Web app -> Anyone
 */
var SHEET_DON_HANG = 'DonHang';
var SHEET_THEO_DOI_NGAY = 'TheoDoiNgay';
var SHEET_DOANH_THU = 'DoanhThu';
var ORDER_LEVEL_COLS = [1, 2, 3, 4, 5, 6, 7, 13, 14, 15];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏔️ Bếp Tây Bắc')
    .addItem('Khởi tạo / Chuẩn hóa các bảng', 'khoiTaoCauTrucSheet')
    .addItem('Cập nhật bảng Theo dõi theo ngày & Doanh thu', 'capNhatTatCaBaoCao')
    .addItem('Gộp đẹp các đơn nhiều món hiện có', 'gopCacDonHienCo')
    .addToUi();
}

function capNhatTatCaBaoCao() {
  capNhatBaoCaoDoanhThu();
  capNhatBangTheoDoiNgay();
}

function doGet() {
  khoiTaoCauTrucSheet();
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'Bep Tay Bac Google Sheets Sync', timestamp: new Date().toISOString() })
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
      capNhatTatCaBaoCao();
      return jsonResponse({ ok: true, synced: syncedCount });
    }
    if (payload.order) {
      var insertedNew = upsertOrderRows(payload.order);
      capNhatTatCaBaoCao();
      return jsonResponse({ ok: true, orderId: payload.order.id || '', insertedNew: insertedNew });
    }
    return jsonResponse({ ok: false, message: 'Payload không có dữ liệu đơn hàng.' });
  } catch (err) {
    return jsonResponse({ ok: false, message: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function khoiTaoCauTrucSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG) || ss.insertSheet(SHEET_DON_HANG);
  if (donSheet.getLastRow() === 0) {
    donSheet.getRange(1, 1, 1, 15).setValues([[
      'Thời gian', 'Mã đơn', 'Khách hàng', 'Số điện thoại', 'Hình thức', 'Số bàn',
      'Thanh toán', 'Mã món', 'Tên món', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Tổng đơn', 'Trạng thái', 'Ghi chú'
    ]]);
    formatHeaderRow(donSheet, 15);
    donSheet.setFrozenRows(1);
  }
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
  }
  var tdSheet = ss.getSheetByName(SHEET_THEO_DOI_NGAY);
  if (!tdSheet) {
    ss.insertSheet(SHEET_THEO_DOI_NGAY);
    capNhatBangTheoDoiNgay();
  }
}

function formatHeaderRow(sheet, colCount) {
  sheet.getRange(1, 1, 1, colCount).setBackground('#013230').setFontColor('#FFFFFF').setFontWeight('bold').setVerticalAlignment('middle');
}

function formatOrderBlock(donSheet, startRow, rowCount, orderIndex) {
  var blockRange = donSheet.getRange(startRow, 1, rowCount, 15);
  blockRange
    .setBackground(orderIndex % 2 === 0 ? '#FFFFFF' : '#F8F4EC')
    .setVerticalAlignment('middle')
    .setBorder(true, true, true, true, false, false, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);
  donSheet.getRange(startRow, 11, rowCount, 3).setNumberFormat('#,##0');
  donSheet.getRange(startRow, 2, 1, 1).setFontWeight('bold');
  donSheet.getRange(startRow, 13, 1, 1).setFontWeight('bold');
  if (rowCount > 1) {
    try {
      for (var c = 0; c < ORDER_LEVEL_COLS.length; c++) {
        donSheet.getRange(startRow, ORDER_LEVEL_COLS[c], rowCount, 1).mergeVertically();
      }
    } catch (mergeErr) {
      // Nếu bật định dạng Table (Bảng_1) trên Google Sheets thì bỏ qua merge để không chặn tính doanh thu
    }
  }
}

function extractDateOnly(cellVal) {
  if (!cellVal) return '';
  if (Object.prototype.toString.call(cellVal) === '[object Date]' && !isNaN(cellVal.getTime())) {
    return Utilities.formatDate(cellVal, Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy');
  }
  var match = String(cellVal).trim().match(/(\\d{2}\\/\\d{2}\\/\\d{4})/);
  return match ? match[1] : '';
}

function getLastRecordedDate(donSheet) {
  var lastRow = donSheet.getLastRow();
  if (lastRow <= 1) return '';
  var colA = donSheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = colA.length - 1; i >= 0; i--) {
    var d = extractDateOnly(colA[i][0]);
    if (d) return d;
  }
  return '';
}

function appendNewDayDivider(donSheet, dateStr) {
  var rowIdx = donSheet.getLastRow() + 1;
  donSheet.getRange(rowIdx, 1, 1, 15).setValues([['Đơn ngày mới - ' + dateStr, '', '', '', '', '', '', '', '', '', '', '', '', '', '']]);
  donSheet.getRange(rowIdx, 1, 1, 15).setBackground('#D1FAE5').setFontColor('#013230').setFontWeight('bold').setVerticalAlignment('middle');
}

function countDistinctOrders(donSheet) {
  var lastRow = donSheet.getLastRow();
  if (lastRow <= 1) return 0;
  var codes = donSheet.getRange(2, 2, lastRow - 1, 1).getValues();
  var seen = {}, count = 0;
  for (var i = 0; i < codes.length; i++) {
    var code = String(codes[i][0] || '').trim();
    if (code && !seen[code]) { seen[code] = true; count++; }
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
      if (String(codes[r][0] || '').trim() === orderId) existingRows.push(r + 2);
    }
  }
  var statusVi = mapStatusLabel(order.status);
  if (existingRows.length > 0) {
    for (var i = 0; i < existingRows.length; i++) donSheet.getRange(existingRows[i], 14).setValue(statusVi);
    return false;
  }

  var items = Array.isArray(order.items) ? order.items : [];
  if (items.length === 0) return false;
  var timeLabel = formatDateTime(order.createdAt);
  var orderDateStr = extractDateOnly(timeLabel);
  if (orderDateStr && orderDateStr !== getLastRecordedDate(donSheet)) {
    appendNewDayDivider(donSheet, orderDateStr);
  }
  var diningLabel = order.diningType === 'takeaway' ? 'Mang về' : 'Ăn tại quán';
  var tableLabel = order.diningType === 'takeaway' ? '-' : (order.tableNumber || '');
  var paymentLabel = mapPaymentLabel(order.paymentMethod);
  var customerName = order.customer && order.customer.name ? order.customer.name : '';
  var customerPhone = order.customer && order.customer.phone ? "'" + String(order.customer.phone) : '';
  var orderTotal = Number(order.total) || 0;
  var note = order.note || '';

  var rowsToAppend = [];
  for (var j = 0; j < items.length; j++) {
    var item = items[j], qty = Number(item.quantity) || 1, price = Number(item.price) || 0, isFirst = j === 0;
    rowsToAppend.push([
      isFirst ? timeLabel : '', isFirst ? orderId : '', isFirst ? customerName : '', isFirst ? customerPhone : '',
      isFirst ? diningLabel : '', isFirst ? tableLabel : '', isFirst ? paymentLabel : '',
      item.menu_item_id || item.id || '', item.name || '', qty, price, qty * price,
      isFirst ? orderTotal : '', isFirst ? statusVi : '', isFirst ? note : ''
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
  var startIdx = 0, orderIdx = 0;
  while (startIdx < rows.length) {
    if (String(rows[startIdx][0] || '').trim().indexOf('Đơn ngày mới') === 0) { startIdx++; continue; }
    var code = String(rows[startIdx][1] || '').trim();
    var endIdx = startIdx;
    while (endIdx + 1 < rows.length) {
      if (String(rows[endIdx + 1][0] || '').trim().indexOf('Đơn ngày mới') === 0) break;
      var nextCode = String(rows[endIdx + 1][1] || '').trim();
      if (nextCode === code || nextCode === '') {
        for (var c = 0; c < ORDER_LEVEL_COLS.length; c++) donSheet.getRange(endIdx + 3, ORDER_LEVEL_COLS[c]).setValue('');
        endIdx++;
      } else break;
    }
    formatOrderBlock(donSheet, startIdx + 2, endIdx - startIdx + 1, orderIdx);
    orderIdx++;
    startIdx = endIdx + 1;
  }
  capNhatTatCaBaoCao();
}

function capNhatBangTheoDoiNgay() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG);
  var tdSheet = ss.getSheetByName(SHEET_THEO_DOI_NGAY) || ss.insertSheet(SHEET_THEO_DOI_NGAY);
  if (!donSheet) return;
  tdSheet.clear();

  var lastRow = donSheet.getLastRow();
  var ordersByOrder = [];
  if (lastRow > 1) {
    var rows = donSheet.getRange(2, 1, lastRow - 1, 15).getValues();
    var currentOrder = null;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var colA = String(r[0] || '').trim();
      if (colA.indexOf('Đơn ngày mới') === 0) { currentOrder = null; continue; }
      var code = String(r[1] || '').trim();
      if (code) {
        var fullTime = r[0] instanceof Date
          ? Utilities.formatDate(r[0], Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss')
          : colA;
        var dateKey = extractDateOnly(r[0]) || 'Khác';
        var shortTime = fullTime.length >= 16 ? fullTime.slice(11, 16) : fullTime;
        var dining = String(r[4] || '').trim();
        var table = String(r[5] || '').trim();
        var diningDisplay = dining === 'Mang về' ? 'Mang về' : (table && table !== '-' ? 'Ăn tại quán • ' + table : 'Ăn tại quán');
        currentOrder = {
          code: code, dateKey: dateKey, time: shortTime, customer: String(r[2] || '').trim(),
          phone: String(r[3] || '').trim(), dining: diningDisplay, payment: String(r[6] || '').trim(),
          items: [], lineRevenue: 0, total: Number(r[12]) || 0, status: String(r[13] || 'Đơn mới').trim(), note: String(r[14] || '').trim()
        };
        ordersByOrder.push(currentOrder);
      }
      if (currentOrder) {
        var dishName = String(r[8] || '').trim(), qty = Number(r[9]) || 0, lineAmt = Number(r[11]) || 0;
        if (dishName) { currentOrder.items.push(qty + '× ' + dishName); currentOrder.lineRevenue += lineAmt; }
        if (!currentOrder.total && lineAmt > 0) currentOrder.total += lineAmt;
      }
    }
  }

  var dayBuckets = {}, dayKeys = [];
  for (var k = 0; k < ordersByOrder.length; k++) {
    var ord = ordersByOrder[k];
    if (!dayBuckets[ord.dateKey]) { dayBuckets[ord.dateKey] = []; dayKeys.push(ord.dateKey); }
    dayBuckets[ord.dateKey].push(ord);
  }
  dayKeys.sort(function (a, b) {
    var pa = a.split('/'), pb = b.split('/');
    if (pa.length === 3 && pb.length === 3) {
      return new Date(Number(pb[2]), Number(pb[1]) - 1, Number(pb[0])).getTime() - new Date(Number(pa[2]), Number(pa[1]) - 1, Number(pa[0])).getTime();
    }
    return b.localeCompare(a);
  });

  tdSheet.getRange(1, 1, 1, 10).merge();
  tdSheet.getRange(1, 1).setValue('QUẢN LÝ ĐƠN HÀNG THEO NGÀY • ' + ordersByOrder.length + ' ĐƠN').setFontSize(9).setFontWeight('bold').setFontColor('#5C6F6D');
  tdSheet.getRange(2, 1, 1, 10).merge();
  tdSheet.getRange(2, 1).setValue('Theo dõi đơn hàng hàng ngày — Bếp Tây Bắc').setFontSize(15).setFontWeight('bold').setFontColor('#013230');
  tdSheet.getRange(3, 1, 1, 10).setValues([[
    'Mã đơn', 'Giờ đặt', 'Khách hàng', 'Số điện thoại', 'Hình thức / Bàn',
    'Danh sách món đặt cùng lúc', 'Thanh toán', 'Tổng đơn (VNĐ)', 'Trạng thái', 'Ghi chú'
  ]]);
  tdSheet.getRange(3, 1, 1, 10).setBackground('#013230').setFontColor('#FFFFFF').setFontWeight('bold').setVerticalAlignment('middle');
  tdSheet.setFrozenRows(3);

  var writeRow = 4;
  for (var dIdx = 0; dIdx < dayKeys.length; dIdx++) {
    var dKey = dayKeys[dIdx], list = dayBuckets[dKey].slice().reverse(), dayReadyRev = 0;
    for (var m = 0; m < list.length; m++) {
      if (list[m].status === 'Hoàn thành') dayReadyRev += list[m].lineRevenue || list[m].total;
    }
    var revStr = String(Math.round(dayReadyRev)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.') + ' đ';
    tdSheet.getRange(writeRow, 1, 1, 7).merge();
    tdSheet.getRange(writeRow, 1).setValue('📅 Ngày ' + dKey + '  (' + list.length + ' đơn)');
    tdSheet.getRange(writeRow, 8, 1, 3).merge();
    tdSheet.getRange(writeRow, 8).setValue('Tổng doanh thu ngày: ' + revStr).setHorizontalAlignment('right');
    tdSheet.getRange(writeRow, 1, 1, 10).setBackground('#F3EBDD').setFontColor('#013230').setFontWeight('bold').setVerticalAlignment('middle');
    writeRow++;

    var blockRows = [];
    for (var n = 0; n < list.length; n++) {
      var itemOrd = list[n];
      blockRows.push([
        itemOrd.code, itemOrd.time, itemOrd.customer, itemOrd.phone ? "'" + itemOrd.phone.replace(/^'+/, '') : '',
        itemOrd.dining, itemOrd.items.join(' • '), itemOrd.payment, itemOrd.total, itemOrd.status, itemOrd.note
      ]);
    }
    if (blockRows.length > 0) {
      var startBlock = writeRow;
      tdSheet.getRange(startBlock, 1, blockRows.length, 10).setValues(blockRows);
      tdSheet.getRange(startBlock, 1, blockRows.length, 10).setVerticalAlignment('middle').setWrap(true)
        .setBorder(true, true, true, true, true, true, '#E2E8F0', SpreadsheetApp.BorderStyle.SOLID);
      tdSheet.getRange(startBlock, 1, blockRows.length, 1).setFontWeight('bold');
      tdSheet.getRange(startBlock, 8, blockRows.length, 1).setNumberFormat('#,##0').setFontWeight('bold');
      for (var sIdx = 0; sIdx < list.length; sIdx++) {
        var st = list[sIdx].status, stCell = tdSheet.getRange(startBlock + sIdx, 9);
        stCell.setFontWeight('bold').setHorizontalAlignment('center');
        if (st === 'Hoàn thành') stCell.setBackground('#DCFCE7').setFontColor('#15803D');
        else if (st === 'Đang nấu') stCell.setBackground('#E0F2FE').setFontColor('#0369A1');
        else if (st === 'Đã hủy') { stCell.setBackground('#FEE2E2').setFontColor('#B91C1C'); tdSheet.getRange(startBlock + sIdx, 1, 1, 10).setFontLine('line-through').setFontColor('#94A3B8'); }
        else stCell.setBackground('#FEF3C7').setFontColor('#B45309');
      }
      writeRow += blockRows.length;
    }
  }
  tdSheet.setColumnWidths(1, 1, 95); tdSheet.setColumnWidths(2, 1, 75); tdSheet.setColumnWidths(3, 1, 145);
  tdSheet.setColumnWidths(4, 1, 110); tdSheet.setColumnWidths(5, 1, 150); tdSheet.setColumnWidths(6, 1, 310);
  tdSheet.setColumnWidths(7, 1, 125); tdSheet.setColumnWidths(8, 1, 120); tdSheet.setColumnWidths(9, 1, 110); tdSheet.setColumnWidths(10, 1, 160);
}

function capNhatBaoCaoDoanhThu() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG);
  var dtSheet = ss.getSheetByName(SHEET_DOANH_THU);
  if (!donSheet || !dtSheet) return;
  var lastRow = donSheet.getLastRow();
  var orderStatusByCode = {}, readyRevenue = 0;
  if (lastRow > 1) {
    var rows = donSheet.getRange(2, 1, lastRow - 1, 14).getValues();
    var activeCode = '', activeStatus = '';
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().indexOf('Đơn ngày mới') === 0) { activeCode = ''; activeStatus = ''; continue; }
      var rowCode = String(rows[i][1] || '').trim();
      var rowStatus = String(rows[i][13] || '').trim();
      if (rowCode) { activeCode = rowCode; activeStatus = rowStatus; }
      else if (rowStatus) { activeStatus = rowStatus; }
      if (!activeCode) continue;
      orderStatusByCode[activeCode] = activeStatus;
      if (activeStatus === 'Hoàn thành') readyRevenue += Number(rows[i][11]) || 0;
    }
  }
  var totalOrders = 0, readyCount = 0, cancelledCount = 0;
  for (var key in orderStatusByCode) {
    if (Object.prototype.hasOwnProperty.call(orderStatusByCode, key)) {
      totalOrders++;
      if (orderStatusByCode[key] === 'Hoàn thành') readyCount++;
      if (orderStatusByCode[key] === 'Đã hủy') cancelledCount++;
    }
  }
  dtSheet.getRange(2, 2, 5, 1).setValues([
    [totalOrders], [readyCount], [cancelledCount], [readyRevenue], [formatDateTime(new Date().toISOString())]
  ]);
}

function mapStatusLabel(s) {
  return s === 'Preparing' ? 'Đang nấu' : s === 'Ready' ? 'Hoàn thành' : s === 'Cancelled' ? 'Đã hủy' : 'Đơn mới';
}
function mapPaymentLabel(m) {
  return m === 'qr' ? 'Chuyển khoản QR' : m === 'ewallet' ? 'Ví điện tử' : 'Tiền mặt';
}
function formatDateTime(iso) {
  var d = iso ? new Date(iso) : new Date();
  if (isNaN(d.getTime())) d = new Date();
  return Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss');
}

function tuDongThemDongNgayMoi() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_DON_HANG);
  if (!sheet) return;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var colAValues = sheet.getRange(1, 1, lastRow, 1).getValues();
  var currentDateStr = extractDateOnly(colAValues[lastRow - 1][0]);
  if (!currentDateStr) return;
  var prevDateStr = '';
  for (var i = lastRow - 2; i >= 1; i--) {
    var val = colAValues[i][0];
    if (typeof val === 'string' && val.indexOf('Đơn ngày mới') === 0) {
      if (val.indexOf(currentDateStr) !== -1) return;
      break;
    }
    var d = extractDateOnly(val);
    if (d) { prevDateStr = d; break; }
  }
  if (prevDateStr && currentDateStr !== prevDateStr) {
    sheet.insertRowBefore(lastRow);
    sheet.getRange(lastRow, 1, 1, 15).setValues([['Đơn ngày mới - ' + currentDateStr, '', '', '', '', '', '', '', '', '', '', '', '', '', '']]);
    sheet.getRange(lastRow, 1, 1, 15).setBackground('#D1FAE5').setFontColor('#013230').setFontWeight('bold').setVerticalAlignment('middle');
  }
}`;

const DEFAULT_CONFIG = {
  enabled: false,
  webhookUrl: '',
  syncOnCreate: true,
  syncOnStatusChange: true,
  lastSyncAt: null,
  lastSyncStatus: '',
  lastSyncMessage: ''
};

function readLocalConfig() {
  try {
    const raw = localStorage.getItem(SHEETS_CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function writeLocalConfig(config) {
  try {
    localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Bỏ qua lỗi quota localStorage
  }
}

function isValidHttpUrl(url) {
  try {
    const parsed = new URL(String(url || '').trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function postBrowserWebhook(webhookUrl, payload) {
  await fetch(webhookUrl, {
    method: 'POST',
    mode: 'no-cors',
    keepalive: true,
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
}

export async function getSheetsConfig() {
  if (USE_MOCK) {
    return readLocalConfig();
  }
  return await apiRequest('/integrations/google-sheets', { method: 'GET' });
}

export async function saveSheetsConfig(config) {
  const cleanUrl = String(config?.webhookUrl || '').trim();
  if (config?.enabled && !isValidHttpUrl(cleanUrl)) {
    throw new Error('Vui lòng nhập đường dẫn Google Apps Script Web App URL hợp lệ (https://...).');
  }

  if (USE_MOCK) {
    const current = readLocalConfig();
    const updated = {
      ...current,
      enabled: Boolean(config?.enabled),
      webhookUrl: cleanUrl,
      syncOnCreate: config?.syncOnCreate !== false,
      syncOnStatusChange: config?.syncOnStatusChange !== false
    };
    writeLocalConfig(updated);
    return updated;
  }

  return await apiRequest('/integrations/google-sheets', {
    method: 'PUT',
    body: JSON.stringify({
      enabled: Boolean(config?.enabled),
      webhookUrl: cleanUrl,
      syncOnCreate: config?.syncOnCreate !== false,
      syncOnStatusChange: config?.syncOnStatusChange !== false
    })
  });
}

export async function testSheetsWebhook(webhookUrl) {
  const cleanUrl = String(webhookUrl || '').trim();
  if (!isValidHttpUrl(cleanUrl)) {
    throw new Error('Vui lòng nhập đường dẫn Web App URL hợp lệ (https://...).');
  }

  if (USE_MOCK) {
    await postBrowserWebhook(cleanUrl, { action: 'ping' });
    return {
      ok: true,
      message: 'Đã gửi tín hiệu kiểm tra tới Google Sheets! Hãy mở trang tính để xem các tab mới.'
    };
  }

  return await apiRequest('/integrations/google-sheets/test', {
    method: 'POST',
    body: JSON.stringify({ webhookUrl: cleanUrl })
  });
}

export async function syncOrdersBatchToSheets(orders = [], webhookUrl = '') {
  const cleanUrl = String(webhookUrl || '').trim();

  if (USE_MOCK) {
    const cfg = readLocalConfig();
    const targetUrl = cleanUrl || cfg.webhookUrl;
    if (!isValidHttpUrl(targetUrl)) {
      throw new Error('Chưa cấu hình Google Apps Script Web App URL hợp lệ.');
    }
    await postBrowserWebhook(targetUrl, {
      action: 'sync_batch',
      orders
    });
    const updated = {
      ...cfg,
      lastSyncAt: new Date().toISOString(),
      lastSyncStatus: 'ok',
      lastSyncMessage: `Đã gửi ${orders.length} đơn hàng sang Google Sheets`
    };
    writeLocalConfig(updated);
    return {
      ok: true,
      syncedCount: orders.length,
      message: updated.lastSyncMessage
    };
  }

  return await apiRequest('/integrations/google-sheets/sync', {
    method: 'POST',
    body: JSON.stringify({
      webhookUrl: cleanUrl || null,
      orderIds: orders.map((o) => o.id).filter(Boolean)
    })
  });
}

/**
 * Tự đồng bộ ngầm đơn hàng sang Google Sheets ở chế độ giả lập (khi chạy Backend thật, OrderApi/KitchenWorker tự lo).
 */
export function syncSingleOrderIfEnabled(order, action = 'order') {
  if (!USE_MOCK || !order) return;

  const cfg = readLocalConfig();
  if (!cfg.enabled || !isValidHttpUrl(cfg.webhookUrl)) return;
  if (action === 'order' && !cfg.syncOnCreate) return;
  if (action === 'status' && !cfg.syncOnStatusChange) return;

  postBrowserWebhook(cfg.webhookUrl, {
    action,
    event: action === 'order' ? 'OrderCreated' : 'OrderStatusChanged',
    order
  })
    .then(() => {
      writeLocalConfig({
        ...readLocalConfig(),
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: 'ok',
        lastSyncMessage: `Đã tự đồng bộ đơn ${order.id} (${order.status})`
      });
    })
    .catch(() => {
      // Không làm gián đoạn thao tác đặt món/bếp
    });
}
