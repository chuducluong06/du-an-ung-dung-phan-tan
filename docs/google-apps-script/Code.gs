/**
 * BẾP TÂY BẮC — GOOGLE APPS SCRIPT TỰ ĐỘNG ĐỒNG BỘ ĐƠN HÀNG & DOANH THU
 * ----------------------------------------------------------------------
 * Cách cài đặt / cập nhật:
 * 1. Mở Google Sheets -> Tiện ích mở rộng (Extensions) -> Apps Script
 * 2. Dán đè toàn bộ code này vào Mã.gs / Code.gs và bấm Lưu (Ctrl+S)
 * 3. Bấm Triển khai (Deploy) -> Quản lý các bản triển khai -> Bấm hình bút chì -> Phiên bản mới -> Triển khai
 */

var SHEET_DON_HANG = 'DonHang';
var SHEET_THEO_DOI_NGAY = 'TheoDoiNgay';
var SHEET_DOANH_THU = 'DoanhThu';

// Các cột thuộc thông tin chung của 1 đơn hàng (sẽ được gộp dọc nếu đơn có nhiều món)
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
      capNhatTatCaBaoCao();
      return jsonResponse({ ok: true, synced: syncedCount });
    }

    if (payload.order) {
      var insertedNew = upsertOrderRows(payload.order);
      capNhatTatCaBaoCao();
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

  // Tự động tạo bảng TheoDoiNgay ("Theo dõi đơn hàng hàng ngày")
  var tdSheet = ss.getSheetByName(SHEET_THEO_DOI_NGAY);
  if (!tdSheet) {
    tdSheet = ss.insertSheet(SHEET_THEO_DOI_NGAY);
    capNhatBangTheoDoiNgay();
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
  var text = String(cellVal).trim();
  var match = text.match(/(\d{2}\/\d{2}\/\d{4})/);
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
  donSheet
    .getRange(rowIdx, 1, 1, 15)
    .setValues([['Đơn ngày mới - ' + dateStr, '', '', '', '', '', '', '', '', '', '', '', '', '', '']]);
  donSheet
    .getRange(rowIdx, 1, 1, 15)
    .setBackground('#D1FAE5')
    .setFontColor('#013230')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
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
  var orderDateStr = extractDateOnly(timeLabel);
  var lastRecordedDate = getLastRecordedDate(donSheet);

  // Tự động chèn dòng phân cách khi sang ngày mới (hoặc đơn đầu tiên của bảng)
  if (orderDateStr && orderDateStr !== lastRecordedDate) {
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
    var firstCol = String(rows[startIdx][0] || '').trim();
    if (firstCol.indexOf('Đơn ngày mới') === 0) {
      startIdx++;
      continue;
    }

    var code = String(rows[startIdx][1] || '').trim();
    var endIdx = startIdx;
    while (endIdx + 1 < rows.length) {
      var nextColA = String(rows[endIdx + 1][0] || '').trim();
      if (nextColA.indexOf('Đơn ngày mới') === 0) break;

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

  capNhatTatCaBaoCao();
}

/**
 * Tự động tạo & làm mới bảng "TheoDoiNgay" (QUẢN LÝ ĐƠN HÀNG THEO NGÀY — Theo dõi đơn hàng hàng ngày)
 * gom nhóm theo từng ngày từ mới nhất đến cũ nhất mỗi khi có đơn mới hoặc đổi trạng thái.
 */
function capNhatBangTheoDoiNgay() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var donSheet = ss.getSheetByName(SHEET_DON_HANG);
  var tdSheet = ss.getSheetByName(SHEET_THEO_DOI_NGAY) || ss.insertSheet(SHEET_THEO_DOI_NGAY);
  if (!donSheet) return;

  tdSheet.clear();

  var lastRow = donSheet.getLastRow();
  var ordersByOrder = [];
  var orderMap = {};

  if (lastRow > 1) {
    var rows = donSheet.getRange(2, 1, lastRow - 1, 15).getValues();
    var currentOrder = null;

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var colA = String(r[0] || '').trim();
      if (colA.indexOf('Đơn ngày mới') === 0) {
        currentOrder = null;
        continue;
      }

      var code = String(r[1] || '').trim();
      if (code) {
        var fullTime = r[0] instanceof Date
          ? Utilities.formatDate(r[0], Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss')
          : colA;
        var dateKey = extractDateOnly(r[0]) || 'Khác';
        var shortTime = fullTime.length >= 16 ? fullTime.slice(11, 16) : fullTime;
        var dining = String(r[4] || '').trim();
        var table = String(r[5] || '').trim();
        var diningDisplay = dining === 'Mang về'
          ? 'Mang về'
          : (table && table !== '-' ? 'Ăn tại quán • ' + table : 'Ăn tại quán');

        currentOrder = {
          code: code,
          dateKey: dateKey,
          time: shortTime,
          customer: String(r[2] || '').trim(),
          phone: String(r[3] || '').trim(),
          dining: diningDisplay,
          payment: String(r[6] || '').trim(),
          items: [],
          lineRevenue: 0,
          total: Number(r[12]) || 0,
          status: String(r[13] || 'Đơn mới').trim(),
          note: String(r[14] || '').trim()
        };
        orderMap[code + '::' + i] = currentOrder;
        ordersByOrder.push(currentOrder);
      }

      if (currentOrder) {
        var dishName = String(r[8] || '').trim();
        var qty = Number(r[9]) || 0;
        var lineAmt = Number(r[11]) || 0;
        if (dishName) {
          currentOrder.items.push(qty + '× ' + dishName);
          currentOrder.lineRevenue += lineAmt;
        }
        if (!currentOrder.total && lineAmt > 0) {
          currentOrder.total += lineAmt;
        }
      }
    }
  }

  // Gom đơn theo ngày (ngày mới nhất xếp lên đầu)
  var dayBuckets = {};
  var dayKeys = [];
  for (var k = 0; k < ordersByOrder.length; k++) {
    var ord = ordersByOrder[k];
    if (!dayBuckets[ord.dateKey]) {
      dayBuckets[ord.dateKey] = [];
      dayKeys.push(ord.dateKey);
    }
    dayBuckets[ord.dateKey].push(ord);
  }

  dayKeys.sort(function (a, b) {
    var pa = a.split('/');
    var pb = b.split('/');
    if (pa.length === 3 && pb.length === 3) {
      return new Date(Number(pb[2]), Number(pb[1]) - 1, Number(pb[0])).getTime() -
        new Date(Number(pa[2]), Number(pa[1]) - 1, Number(pa[0])).getTime();
    }
    return b.localeCompare(a);
  });

  // Tiêu đề chính giống giao diện Quản lý đơn hàng theo ngày
  tdSheet.getRange(1, 1, 1, 10).merge();
  tdSheet.getRange(1, 1).setValue('QUẢN LÝ ĐƠN HÀNG THEO NGÀY • ' + ordersByOrder.length + ' ĐƠN')
    .setFontSize(9).setFontWeight('bold').setFontColor('#5C6F6D');

  tdSheet.getRange(2, 1, 1, 10).merge();
  tdSheet.getRange(2, 1).setValue('Theo dõi đơn hàng hàng ngày — Bếp Tây Bắc')
    .setFontSize(15).setFontWeight('bold').setFontColor('#013230');

  tdSheet.getRange(3, 1, 1, 10).setValues([[
    'Mã đơn', 'Giờ đặt', 'Khách hàng', 'Số điện thoại', 'Hình thức / Bàn',
    'Danh sách món đặt cùng lúc', 'Thanh toán', 'Tổng đơn (VNĐ)', 'Trạng thái', 'Ghi chú'
  ]]);
  tdSheet.getRange(3, 1, 1, 10)
    .setBackground('#013230')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  tdSheet.setFrozenRows(3);

  var writeRow = 4;
  for (var dIdx = 0; dIdx < dayKeys.length; dIdx++) {
    var dKey = dayKeys[dIdx];
    var list = dayBuckets[dKey].slice().reverse();
    var dayReadyRev = 0;
    for (var m = 0; m < list.length; m++) {
      if (list[m].status === 'Hoàn thành') {
        dayReadyRev += list[m].lineRevenue || list[m].total;
      }
    }
    var revStr = String(Math.round(dayReadyRev)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';

    // Dòng tiêu đề nhóm ngày
    tdSheet.getRange(writeRow, 1, 1, 7).merge();
    tdSheet.getRange(writeRow, 1).setValue('📅 Ngày ' + dKey + '  (' + list.length + ' đơn)');
    tdSheet.getRange(writeRow, 8, 1, 3).merge();
    tdSheet.getRange(writeRow, 8).setValue('Tổng doanh thu ngày: ' + revStr)
      .setHorizontalAlignment('right');
    tdSheet.getRange(writeRow, 1, 1, 10)
      .setBackground('#F3EBDD')
      .setFontColor('#013230')
      .setFontWeight('bold')
      .setVerticalAlignment('middle');
    writeRow++;

    var blockRows = [];
    for (var n = 0; n < list.length; n++) {
      var itemOrd = list[n];
      blockRows.push([
        itemOrd.code,
        itemOrd.time,
        itemOrd.customer,
        itemOrd.phone ? "'" + itemOrd.phone.replace(/^'+/, '') : '',
        itemOrd.dining,
        itemOrd.items.join(' • '),
        itemOrd.payment,
        itemOrd.total,
        itemOrd.status,
        itemOrd.note
      ]);
    }

    if (blockRows.length > 0) {
      var startBlock = writeRow;
      tdSheet.getRange(startBlock, 1, blockRows.length, 10).setValues(blockRows);
      tdSheet.getRange(startBlock, 1, blockRows.length, 10)
        .setVerticalAlignment('middle')
        .setWrap(true)
        .setBorder(true, true, true, true, true, true, '#E2E8F0', SpreadsheetApp.BorderStyle.SOLID);
      tdSheet.getRange(startBlock, 1, blockRows.length, 1).setFontWeight('bold');
      tdSheet.getRange(startBlock, 8, blockRows.length, 1).setNumberFormat('#,##0').setFontWeight('bold');

      for (var sIdx = 0; sIdx < list.length; sIdx++) {
        var st = list[sIdx].status;
        var stCell = tdSheet.getRange(startBlock + sIdx, 9);
        stCell.setFontWeight('bold').setHorizontalAlignment('center');
        if (st === 'Hoàn thành') {
          stCell.setBackground('#DCFCE7').setFontColor('#15803D');
        } else if (st === 'Đang nấu') {
          stCell.setBackground('#E0F2FE').setFontColor('#0369A1');
        } else if (st === 'Đã hủy') {
          stCell.setBackground('#FEE2E2').setFontColor('#B91C1C');
          tdSheet.getRange(startBlock + sIdx, 1, 1, 10).setFontLine('line-through').setFontColor('#94A3B8');
        } else {
          stCell.setBackground('#FEF3C7').setFontColor('#B45309');
        }
      }
      writeRow += blockRows.length;
    }
  }

  tdSheet.setColumnWidths(1, 1, 95);
  tdSheet.setColumnWidths(2, 1, 75);
  tdSheet.setColumnWidths(3, 1, 145);
  tdSheet.setColumnWidths(4, 1, 110);
  tdSheet.setColumnWidths(5, 1, 150);
  tdSheet.setColumnWidths(6, 1, 310);
  tdSheet.setColumnWidths(7, 1, 125);
  tdSheet.setColumnWidths(8, 1, 120);
  tdSheet.setColumnWidths(9, 1, 110);
  tdSheet.setColumnWidths(10, 1, 160);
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
      var rowA = String(rows[i][0] || '').trim();
      if (rowA.indexOf('Đơn ngày mới') === 0) {
        activeCode = '';
        activeStatus = '';
        continue;
      }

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

/**
 * Trigger tùy chọn (Khi có thay đổi / Khi chỉnh sửa) nếu bạn có nhập đơn trực tiếp trên Sheet.
 * Khi đơn bắn từ web qua doPost(), Code.gs đã tự động chèn dòng "Đơn ngày mới - dd/MM/yyyy" sẵn rồi.
 */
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
    if (d) {
      prevDateStr = d;
      break;
    }
  }

  if (prevDateStr && currentDateStr !== prevDateStr) {
    sheet.insertRowBefore(lastRow);
    sheet
      .getRange(lastRow, 1, 1, 15)
      .setValues([['Đơn ngày mới - ' + currentDateStr, '', '', '', '', '', '', '', '', '', '', '', '', '', '']]);
    sheet
      .getRange(lastRow, 1, 1, 15)
      .setBackground('#D1FAE5')
      .setFontColor('#013230')
      .setFontWeight('bold')
      .setVerticalAlignment('middle');
  }
}
