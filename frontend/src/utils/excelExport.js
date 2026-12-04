import { ORDER_STATUSES } from '../services/orderService';

const STATUS_LABELS = {
  Pending: 'Đơn mới',
  Preparing: 'Đang chế biến',
  Ready: 'Hoàn thành',
  Cancelled: 'Đã hủy'
};

const PAYMENT_LABELS = {
  cash: 'Tiền mặt',
  qr: 'Chuyển khoản QR',
  ewallet: 'Ví điện tử'
};

const textEncoder = new TextEncoder();

// Bảng CRC-32 chuẩn để đóng gói file .xlsx (ZIP STORE) không cần thư viện ngoài
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toColumnName(indexZeroBased) {
  let col = '';
  let n = indexZeroBased + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function sanitizeSheetName(name, fallback) {
  const cleaned = String(name || fallback || 'Sheet')
    .replace(/[\\/*?:[\]]/g, ' ')
    .trim();
  return (cleaned || 'Sheet').slice(0, 31);
}

function buildWorksheetXml(rows) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const colWidths = [];

  safeRows.forEach((row) => {
    (row || []).forEach((cell, colIdx) => {
      const rawVal = cell && typeof cell === 'object' ? cell.v : cell;
      const len = String(rawVal ?? '').length;
      colWidths[colIdx] = Math.min(48, Math.max(colWidths[colIdx] || 10, len + 4));
    });
  });

  const colsXml =
    colWidths.length > 0
      ? `<cols>${colWidths
          .map(
            (w, idx) =>
              `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`
          )
          .join('')}</cols>`
      : '';

  const rowsXml = safeRows
    .map((row, rowIdx) => {
      const rowNum = rowIdx + 1;
      const cellsXml = (row || [])
        .map((cell, colIdx) => {
          const ref = `${toColumnName(colIdx)}${rowNum}`;
          const isObj = cell && typeof cell === 'object';
          const value = isObj ? cell.v : cell;
          const styleId = isObj && cell.s !== undefined ? cell.s : rowIdx === 0 ? 1 : 0;

          if (typeof value === 'number' && Number.isFinite(value)) {
            const numStyle = isObj && cell.s !== undefined ? cell.s : 3;
            return `<c r="${ref}" s="${numStyle}"><v>${value}</v></c>`;
          }

          return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escapeXml(
            value
          )}</t></is></c>`;
        })
        .join('');

      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${colsXml}<sheetData>${rowsXml}</sheetData></worksheet>`;
}

function buildStylesXml() {
  // Style IDs: 0=Normal, 1=Header (#013230 + White Bold), 2=Bold Label, 3=Number (#,##0), 4=Bold Number (#,##0)
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF013230"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF013230"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="3" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;
}

function buildZipStore(files) {
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0xf) << 5) |
    (now.getDate() & 0x1f);

  const localParts = [];
  const centralParts = [];
  let offset = 0;

  files.forEach((file) => {
    const nameBytes = textEncoder.encode(file.name);
    const dataBytes = textEncoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  });

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}

function createWorkbookBlob(sheets) {
  const safeSheets = sheets.map((s, idx) => ({
    name: sanitizeSheetName(s.name, `Sheet${idx + 1}`),
    rows: s.rows || []
  }));

  const contentTypeOverrides = safeSheets
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${
          idx + 1
        }.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  const workbookSheetsXml = safeSheets
    .map(
      (s, idx) =>
        `<sheet name="${escapeXml(s.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    )
    .join('');

  const workbookRelsXml = [
    ...safeSheets.map(
      (_, idx) =>
        `<Relationship Id="rId${
          idx + 1
        }" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${
          idx + 1
        }.xml"/>`
    ),
    `<Relationship Id="rId${
      safeSheets.length + 1
    }" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
  ].join('');

  const zipFiles = [
    {
      name: '[Content_Types].xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${contentTypeOverrides}
</Types>`
    },
    {
      name: '_rels/.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
    },
    {
      name: 'xl/workbook.xml',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${workbookSheetsXml}</sheets>
</workbook>`
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRelsXml}</Relationships>`
    },
    {
      name: 'xl/styles.xml',
      content: buildStylesXml()
    },
    ...safeSheets.map((sheet, idx) => ({
      name: `xl/worksheets/sheet${idx + 1}.xml`,
      content: buildWorksheetXml(sheet.rows)
    }))
  ];

  return buildZipStore(zipFiles);
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatTimeVn(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN');
}

function buildOrderSheets(orders = [], reportTitle = 'BÁO CÁO ĐƠN HÀNG BẾP TÂY BẮC') {
  const list = Array.isArray(orders) ? orders : [];
  const pendingCount = list.filter((o) => o.status === ORDER_STATUSES.PENDING).length;
  const preparingCount = list.filter((o) => o.status === ORDER_STATUSES.PREPARING).length;
  const readyOrders = list.filter((o) => o.status === ORDER_STATUSES.READY);
  const cancelledCount = list.filter((o) => o.status === ORDER_STATUSES.CANCELLED).length;

  const readyRevenue = readyOrders.reduce((sum, order) => {
    const itemsSum = (order.items || []).reduce(
      (s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1),
      0
    );
    return sum + itemsSum;
  }, 0);

  // Sheet 1: Tổng quan
  const overviewRows = [
    ['Hạng mục', 'Giá trị'],
    [{ v: 'Báo cáo', s: 2 }, reportTitle],
    [{ v: 'Ngày xuất file', s: 2 }, new Date().toLocaleString('vi-VN')],
    [{ v: 'Tổng số đơn hàng', s: 2 }, { v: list.length, s: 4 }],
    [{ v: 'Đơn mới (Pending)', s: 2 }, { v: pendingCount, s: 3 }],
    [{ v: 'Đang chế biến (Preparing)', s: 2 }, { v: preparingCount, s: 3 }],
    [{ v: 'Hoàn thành (Ready)', s: 2 }, { v: readyOrders.length, s: 4 }],
    [{ v: 'Đã hủy (Cancelled)', s: 2 }, { v: cancelledCount, s: 3 }],
    [{ v: 'Doanh thu hoàn thành (VNĐ)', s: 2 }, { v: readyRevenue, s: 4 }]
  ];

  // Sheet 2: Chi tiết đơn hàng
  const orderRows = [
    [
      'Mã đơn',
      'Thời gian đặt',
      'Khách hàng',
      'Số điện thoại',
      'Hình thức',
      'Số bàn',
      'Thanh toán',
      'Tổng số món',
      'Tổng tiền (VNĐ)',
      'Trạng thái',
      'Ghi chú'
    ]
  ];

  // Sheet 3: Chi tiết từng món theo đơn
  const itemRows = [
    [
      'Mã đơn',
      'Thời gian',
      'Khách hàng',
      'Mã món',
      'Tên món',
      'Số lượng',
      'Đơn giá (VNĐ)',
      'Thành tiền (VNĐ)',
      'Trạng thái'
    ]
  ];

  // Sheet 4: Thống kê món bán chạy (chỉ tính đơn hoàn thành)
  const dishMap = new Map();

  list.forEach((order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
    const statusText = STATUS_LABELS[order.status] || order.status || '';
    const diningText = order.diningType === 'takeaway' ? 'Mang về' : 'Ăn tại quán';
    const tableText = order.diningType === 'takeaway' ? '-' : order.tableNumber || '';
    const payText = PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod || 'Tiền mặt';
    const timeText = formatTimeVn(order.createdAt);

    orderRows.push([
      { v: order.id || '', s: 2 },
      timeText,
      order.customer?.name || '',
      order.customer?.phone || '',
      diningText,
      tableText,
      payText,
      totalQty,
      Number(order.total) || 0,
      statusText,
      order.note || ''
    ]);

    items.forEach((item) => {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      const lineTotal = qty * price;
      const dishId = item.menu_item_id ?? item.id ?? '';
      const dishName = item.name || '';

      itemRows.push([
        order.id || '',
        timeText,
        order.customer?.name || '',
        String(dishId),
        dishName,
        qty,
        price,
        lineTotal,
        statusText
      ]);

      if (order.status === ORDER_STATUSES.READY) {
        const key = `${dishId}::${dishName}`;
        const existing = dishMap.get(key) || {
          id: String(dishId),
          name: dishName,
          category: item.category || '',
          quantity: 0,
          revenue: 0
        };
        existing.quantity += qty;
        existing.revenue += lineTotal;
        dishMap.set(key, existing);
      }
    });
  });

  const dishStatsRows = [
    ['Mã món', 'Tên món', 'Danh mục', 'Số lượng hoàn thành', 'Doanh thu hoàn thành (VNĐ)'],
    ...Array.from(dishMap.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .map((d) => [d.id, d.name, d.category, d.quantity, d.revenue])
  ];

  return [
    { name: 'TongQuan', rows: overviewRows },
    { name: 'ChiTietDonHang', rows: orderRows },
    { name: 'ChiTietMonAn', rows: itemRows },
    { name: 'ThongKeMon', rows: dishStatsRows }
  ];
}

/**
 * Xuất danh sách đơn hàng ra file Excel (.xlsx) nhiều sheet chuẩn tiếng Việt.
 */
export function exportOrdersToExcel(orders = [], options = {}) {
  const todaySlug = new Date().toISOString().slice(0, 10);
  const fileName = options.fileName || `bep-tay-bac-don-hang-${todaySlug}.xlsx`;
  const title = options.title || `Báo cáo đơn hàng ngày ${new Date().toLocaleDateString('vi-VN')}`;
  const sheets = buildOrderSheets(orders, title);
  const blob = createWorkbookBlob(sheets);
  triggerDownload(blob, fileName);
}

/**
 * Xuất lịch sử các ngày làm việc (1 hoặc nhiều bản ghi chốt ca) ra file Excel (.xlsx).
 */
export function exportHistoryRecordsToExcel(records = [], options = {}) {
  const list = Array.isArray(records) ? records : [];
  const allOrders = [];
  const daySummaryRows = [
    ['Mã ca', 'Ngày làm việc', 'Thời điểm chốt', 'Tổng đơn', 'Hoàn thành', 'Đã hủy', 'Doanh thu hoàn thành (VNĐ)', 'Ghi chú']
  ];

  list.forEach((rec) => {
    const recOrders = Array.isArray(rec.orders) ? rec.orders : [];
    const readyOrders = recOrders.filter((o) => o.status === ORDER_STATUSES.READY);
    const cancelledCount = recOrders.filter((o) => o.status === ORDER_STATUSES.CANCELLED).length;
    const readyRev = readyOrders.reduce(
      (sum, o) =>
        sum +
        (o.items || []).reduce(
          (s, it) => s + (Number(it.price) || 0) * (Number(it.quantity) || 1),
          0
        ),
      0
    );

    daySummaryRows.push([
      { v: rec.id || '', s: 2 },
      rec.dateLabel || '',
      formatTimeVn(rec.closedAt),
      recOrders.length,
      readyOrders.length,
      cancelledCount,
      readyRev,
      rec.note || ''
    ]);

    allOrders.push(...recOrders);
  });

  const orderSheets = buildOrderSheets(
    allOrders,
    options.title || 'Báo cáo Lịch sử Ngày Làm Việc — Bếp Tây Bắc'
  );

  const sheets = [
    { name: 'TongKetCacNgay', rows: daySummaryRows },
    ...orderSheets.slice(1)
  ];

  const todaySlug = new Date().toISOString().slice(0, 10);
  const fileName = options.fileName || `bep-tay-bac-lich-su-${todaySlug}.xlsx`;
  const blob = createWorkbookBlob(sheets);
  triggerDownload(blob, fileName);
}
