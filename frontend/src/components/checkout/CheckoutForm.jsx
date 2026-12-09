import React, { useState, useRef, useEffect } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Banknote,
  QrCode,
  Wallet,
  Utensils,
  ShoppingBag,
  AlertCircle,
  History,
  ChevronDown,
  UserCheck,
  Copy,
  Check
} from 'lucide-react';
import CustomerForm from './CustomerForm';
import Button from '../Button';
import { formatCurrency } from '../../data/menuData';
import { ORDERS_STORAGE_KEY } from '../../services/orderService';
import { getScannedTable } from '../../utils/tableSession';

const RECENT_CUSTOMERS_KEY = 'velora_dine_recent_customers';
const CUSTOMER_TTL_MS = 3 * 60 * 60 * 1000; // Lưu danh sách khách đã đặt trong vòng 3 tiếng

function loadRecentCustomersWithin3Hours() {
  const now = Date.now();
  const byPhone = new Map();

  // 1. Đọc từ danh sách khách đã lưu (còn hạn 3 tiếng)
  try {
    const raw = localStorage.getItem(RECENT_CUSTOMERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((c) => {
          if (c?.phone && c?.expiresAt && now <= c.expiresAt) {
            byPhone.set(c.phone, c);
          }
        });
      }
    }
  } catch {
    // Bỏ qua lỗi localStorage
  }

  // 2. Bổ sung thêm các khách đã đặt đơn trong vòng 3 tiếng gần đây từ lịch sử đơn
  try {
    const rawOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (rawOrders) {
      const orders = JSON.parse(rawOrders);
      if (Array.isArray(orders)) {
        orders.forEach((o) => {
          const createdMs = new Date(o?.createdAt).getTime();
          if (
            o?.customer?.phone &&
            Number.isFinite(createdMs) &&
            now - createdMs <= CUSTOMER_TTL_MS &&
            !byPhone.has(o.customer.phone)
          ) {
            byPhone.set(o.customer.phone, {
              name: o.customer.name || '',
              phone: o.customer.phone,
              diningType: o.diningType === 'takeaway' ? 'takeaway' : 'dine_in',
              tableNumber: o.tableNumber || '',
              savedAt: createdMs,
              expiresAt: createdMs + CUSTOMER_TTL_MS
            });
          }
        });
      }
    }
  } catch {
    // Bỏ qua lỗi localStorage
  }

  const validList = Array.from(byPhone.values()).sort(
    (a, b) => (b.savedAt || 0) - (a.savedAt || 0)
  );

  try {
    localStorage.setItem(RECENT_CUSTOMERS_KEY, JSON.stringify(validList));
  } catch {
    // Bỏ qua lỗi localStorage
  }

  return validList;
}

function saveRecentCustomer(entry) {
  const existing = loadRecentCustomersWithin3Hours().filter(
    (c) => c.phone !== entry.phone
  );
  const now = Date.now();
  const updated = [
    {
      ...entry,
      savedAt: now,
      expiresAt: now + CUSTOMER_TTL_MS
    },
    ...existing
  ].slice(0, 10);

  try {
    localStorage.setItem(RECENT_CUSTOMERS_KEY, JSON.stringify(updated));
  } catch {
    // Bỏ qua lỗi localStorage
  }
  return updated;
}

export const QUICK_TABLES = [
  'Bàn 01',
  'Bàn 02',
  'Bàn 03',
  'Bàn 04',
  'Bàn 05',
  'Bàn 06',
  'Bàn 07',
  'Bàn 08'
];

export const PAYMENT_METHODS = [
  {
    id: 'cash',
    label: 'Tiền mặt',
    desc: 'Thanh toán trực tiếp tại quầy / bàn',
    Icon: Banknote
  },
  {
    id: 'qr',
    label: 'Chuyển khoản QR',
    desc: 'Quét mã VietQR nhanh chóng',
    Icon: QrCode
  },
  {
    id: 'ewallet',
    label: 'Ví điện tử',
    desc: 'MoMo / ZaloPay',
    Icon: Wallet
  }
];

// Kiểm tra số điện thoại di động Việt Nam hợp lệ (đúng 10 chữ số bắt đầu bằng 0, hoặc +84 + 9 số)
export function validatePhone(phone) {
  const cleaned = phone.replace(/[\s.-]/g, '');
  return /^(0\d{9}|\+84\d{9})$/.test(cleaned);
}

export default function CheckoutForm({
  onSubmit,
  totalPrice = 0,
  isSubmitting = false,
  disabled = false
}) {
  const [recentCustomers, setRecentCustomers] = useState(() =>
    loadRecentCustomersWithin3Hours()
  );
  const [showRecentMenu, setShowRecentMenu] = useState(false);
  const recentMenuRef = useRef(null);

  const [values, setValues] = useState({
    name: '',
    phone: '',
    note: ''
  });
  const scannedTable = getScannedTable();
  const [diningType, setDiningType] = useState('dine_in'); // 'dine_in' | 'takeaway'
  const [tableNumber, setTableNumber] = useState(() => scannedTable);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [errors, setErrors] = useState({});
  const [copiedStk, setCopiedStk] = useState(false);

  useEffect(() => {
    if (!copiedStk) return;
    const timer = setTimeout(() => setCopiedStk(false), 2000);
    return () => clearTimeout(timer);
  }, [copiedStk]);

  const handleCopyStk = async () => {
    try {
      await navigator.clipboard?.writeText('6999983869');
      setCopiedStk(true);
    } catch {
      setCopiedStk(false);
    }
  };

  useEffect(() => {
    if (!showRecentMenu) return;
    const handleOutside = (e) => {
      if (recentMenuRef.current && !recentMenuRef.current.contains(e.target)) {
        setShowRecentMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showRecentMenu]);

  const handleSelectRecentCustomer = (customer) => {
    setValues((prev) => ({
      ...prev,
      name: customer.name || '',
      phone: customer.phone || ''
    }));
    setDiningType(customer.diningType === 'takeaway' ? 'takeaway' : 'dine_in');
    setTableNumber(customer.tableNumber || '');
    setErrors({});
    setShowRecentMenu(false);
  };

  const handleClearForm = () => {
    setValues({ name: '', phone: '', note: '' });
    setTableNumber('');
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedName = values.name.trim();
    const trimmedPhone = values.phone.trim();

    if (!trimmedName) {
      nextErrors.name = 'Vui lòng nhập họ và tên khách hàng.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Họ và tên phải có ít nhất 2 ký tự.';
    }

    if (!trimmedPhone) {
      nextErrors.phone = 'Vui lòng nhập số điện thoại liên hệ.';
    } else if (!validatePhone(trimmedPhone)) {
      nextErrors.phone = 'Số điện thoại phải gồm đúng 10 chữ số (VD: 0901234567).';
    }

    if (diningType === 'dine_in' && !tableNumber.trim()) {
      nextErrors.tableNumber = 'Vui lòng nhập số bàn khi ăn tại quán (VD: Bàn 05).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const cleanName = values.name.trim();
    const cleanPhone = values.phone.trim();
    const cleanTable = diningType === 'dine_in' ? tableNumber.trim() : '';

    // Lưu thông tin khách vào danh sách đặt gần đây (hạn 3 tiếng)
    const updatedList = saveRecentCustomer({
      name: cleanName,
      phone: cleanPhone,
      diningType,
      tableNumber: cleanTable
    });
    setRecentCustomers(updatedList);

    onSubmit &&
      onSubmit({
        customer: {
          name: cleanName,
          phone: cleanPhone
        },
        note: values.note.trim(),
        diningType,
        tableNumber: cleanTable,
        paymentMethod
      });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem 1.4rem',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.05rem'
      }}
    >
      {/* 1. Thông tin khách hàng */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap',
            marginBottom: '0.2rem'
          }}
        >
          <h2
            style={{
              color: 'var(--primary)',
              fontSize: '1.1rem',
              fontWeight: '800'
            }}
          >
            1. Thông tin khách hàng
          </h2>

          {/* Nút chọn nhanh khách hàng đã đặt trong vòng 3 tiếng */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {(values.name || values.phone) && (
              <button
                type="button"
                onClick={handleClearForm}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: '600',
                  color: 'var(--text-muted)',
                  textDecoration: 'underline'
                }}
              >
                Xóa trắng
              </button>
            )}

            <div ref={recentMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setRecentCustomers(loadRecentCustomersWithin3Hours());
                  setShowRecentMenu((prev) => !prev);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  border: '1.5px solid var(--accent)',
                  backgroundColor: showRecentMenu
                    ? 'var(--accent)'
                    : 'rgba(255, 106, 31, 0.08)',
                  color: showRecentMenu ? 'var(--white)' : 'var(--accent)',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  transition: 'all 0.2s ease'
                }}
              >
                <History size={14} />
                <span>Khách đã đặt ({recentCustomers.length})</span>
                <ChevronDown size={14} />
              </button>

              {showRecentMenu && (
                <div
                  className="fade-in"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    width: '280px',
                    maxWidth: '85vw',
                    backgroundColor: 'var(--white)',
                    borderRadius: 'var(--radius-md)',
                    border: '1.5px solid var(--accent)',
                    boxShadow: '0 10px 28px rgba(1, 50, 48, 0.18)',
                    zIndex: 60,
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      padding: '0.5rem 0.75rem',
                      backgroundColor: 'var(--background)',
                      borderBottom: '1px solid var(--border)',
                      fontSize: '0.76rem',
                      fontWeight: '700',
                      color: 'var(--text-muted)'
                    }}
                  >
                    Khách đặt trong 3 tiếng gần đây
                  </div>

                  {recentCustomers.length === 0 ? (
                    <div
                      style={{
                        padding: '0.9rem 0.75rem',
                        fontSize: '0.82rem',
                        color: 'var(--text-muted)',
                        textAlign: 'center'
                      }}
                    >
                      Chưa có khách nào đặt trong 3 tiếng qua.
                    </div>
                  ) : (
                    <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
                      {recentCustomers.map((c) => (
                        <button
                          key={c.phone}
                          type="button"
                          onClick={() => handleSelectRecentCustomer(c)}
                          style={{
                            width: '100%',
                            padding: '0.6rem 0.75rem',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            borderBottom: '1px solid rgba(1, 50, 48, 0.06)',
                            backgroundColor: 'var(--white)'
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '0.86rem',
                                fontWeight: '700',
                                color: 'var(--primary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                            >
                              {c.name}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {c.phone}
                              {c.diningType === 'dine_in' && c.tableNumber
                                ? ` • ${c.tableNumber}`
                                : c.diningType === 'takeaway'
                                ? ' • Mang về'
                                : ''}
                            </div>
                          </div>
                          <UserCheck size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '0.85rem' }}>
          Bấm <strong>"Khách đã đặt"</strong> để điền nhanh thông tin trong vòng <strong>3 tiếng</strong>.
        </p>

        <CustomerForm values={values} errors={errors} onChange={handleChange} />
      </div>

      {/* 2. Hình thức dùng bữa */}
      <div style={{ paddingTop: '0.9rem', borderTop: '1px solid var(--border)' }}>
        <h3 style={{ color: 'var(--primary)', fontSize: '1rem', fontWeight: '800', marginBottom: '0.55rem' }}>
          2. Hình thức dùng bữa
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
          {[
            { id: 'dine_in', label: 'Ăn tại quán', Icon: Utensils },
            { id: 'takeaway', label: 'Mang về', Icon: ShoppingBag }
          ].map(({ id, label, Icon }) => {
            const active = diningType === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setDiningType(id);
                  if (id === 'takeaway' && errors.tableNumber) {
                    setErrors((prev) => ({ ...prev, tableNumber: '' }));
                  }
                }}
                style={{
                  padding: '0.55rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  backgroundColor: active ? 'rgba(255, 106, 31, 0.08)' : 'var(--white)',
                  color: active ? 'var(--accent)' : 'var(--primary)',
                  fontWeight: '700',
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  transition: 'all 0.2s ease'
                }}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {diningType === 'dine_in' && (
          <div style={{ marginTop: '0.6rem' }}>
            <label
              htmlFor="table-number"
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: '700',
                color: 'var(--primary)',
                marginBottom: '0.28rem'
              }}
            >
              Số bàn <span style={{ color: 'var(--status-cancelled)' }}>*</span>
              {scannedTable && tableNumber.trim() === scannedTable && (
                <span
                  style={{
                    marginLeft: '0.45rem',
                    fontSize: '0.72rem',
                    fontWeight: '700',
                    color: 'var(--status-ready)',
                    backgroundColor: 'rgba(22, 163, 74, 0.1)',
                    padding: '1px 7px',
                    borderRadius: 'var(--radius-full)'
                  }}
                >
                  Tự điền từ mã QR
                </span>
              )}
            </label>
            <input
              id="table-number"
              type="text"
              value={tableNumber}
              onChange={(e) => {
                setTableNumber(e.target.value);
                if (errors.tableNumber) {
                  setErrors((prev) => ({ ...prev, tableNumber: '' }));
                }
              }}
              placeholder="VD: Bàn 05"
              style={{
                width: '100%',
                padding: '0.55rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                border: `1.5px solid ${errors.tableNumber ? 'var(--status-cancelled)' : 'var(--border)'}`,
                outline: 'none',
                fontSize: '0.88rem'
              }}
            />
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.35rem',
                marginTop: '0.45rem'
              }}
            >
              {QUICK_TABLES.map((tbl) => {
                const isSelected =
                  tableNumber.trim().toLowerCase() === tbl.toLowerCase();
                return (
                  <button
                    key={tbl}
                    type="button"
                    onClick={() => {
                      setTableNumber(tbl);
                      if (errors.tableNumber) {
                        setErrors((prev) => ({ ...prev, tableNumber: '' }));
                      }
                    }}
                    style={{
                      padding: '0.26rem 0.65rem',
                      borderRadius: 'var(--radius-full)',
                      border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                      backgroundColor: isSelected
                        ? 'rgba(255, 106, 31, 0.14)'
                        : 'var(--background)',
                      color: isSelected ? 'var(--accent)' : 'var(--primary)',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease'
                    }}
                  >
                    {tbl}
                  </button>
                );
              })}
            </div>
            {errors.tableNumber && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  marginTop: '0.3rem',
                  color: 'var(--status-cancelled)',
                  fontSize: '0.78rem',
                  fontWeight: '500'
                }}
              >
                <AlertCircle size={13} />
                <span>{errors.tableNumber}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Phương thức thanh toán */}
      <div style={{ paddingTop: '0.9rem', borderTop: '1px solid var(--border)' }}>
        <h3 style={{ color: 'var(--primary)', fontSize: '1rem', fontWeight: '800', marginBottom: '0.55rem' }}>
          3. Phương thức thanh toán
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
            gap: '0.6rem'
          }}
        >
          {PAYMENT_METHODS.map(({ id, label, desc, Icon }) => {
            const active = paymentMethod === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setPaymentMethod(id)}
                style={{
                  padding: '0.65rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  backgroundColor: active ? 'rgba(255, 106, 31, 0.08)' : 'var(--white)',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                  transition: 'all 0.2s ease'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontWeight: '800',
                    fontSize: '0.86rem',
                    color: active ? 'var(--accent)' : 'var(--primary)'
                  }}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </div>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: '1.3' }}>
                  {desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* Thẻ thanh toán nhanh kèm mã VietQR khi chọn Chuyển khoản QR */}
        {paymentMethod === 'qr' && (() => {
          const transferContent = `BEPTAYBAC ${values.phone.trim() || 'DATMON'}`;
          const qrUrl = `https://img.vietqr.io/image/MB-6999983869-compact2.png?amount=${Math.max(
            0,
            Math.round(totalPrice)
          )}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(
            'CHU DUC LUONG'
          )}`;

          return (
            <div
              className="fade-in"
              style={{
                marginTop: '0.85rem',
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--background)',
                border: '1px dashed var(--accent)',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}
            >
              <img
                src={qrUrl}
                alt="Mã QR chuyển khoản MB Quân Đội"
                style={{
                  width: '148px',
                  height: '148px',
                  objectFit: 'contain',
                  backgroundColor: 'var(--white)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px',
                  border: '1px solid var(--border)',
                  flexShrink: 0
                }}
              />
              <div
                style={{
                  flex: '1 1 200px',
                  fontSize: '0.88rem',
                  color: 'var(--primary)',
                  lineHeight: '1.65'
                }}
              >
                <div><strong>Ngân hàng:</strong> MB Quân Đội (MB Bank)</div>
                <div><strong>Chủ tài khoản:</strong> <strong>CHU DUC LUONG</strong></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span>
                    <strong>Số tài khoản:</strong>{' '}
                    <strong style={{ letterSpacing: '0.5px' }}>6999983869</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyStk}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: 'var(--radius-full)',
                      border: `1px solid ${copiedStk ? 'var(--status-ready)' : 'var(--accent)'}`,
                      backgroundColor: copiedStk
                        ? 'rgba(22, 163, 74, 0.12)'
                        : 'rgba(255, 106, 31, 0.1)',
                      color: copiedStk ? 'var(--status-ready)' : 'var(--accent)',
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      lineHeight: '1.3'
                    }}
                  >
                    {copiedStk ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedStk ? 'Đã sao chép' : 'Sao chép STK'}</span>
                  </button>
                </div>
                <div>
                  <strong>Số tiền cần chuyển:</strong>{' '}
                  <strong style={{ color: 'var(--accent)' }}>{formatCurrency(totalPrice)}</strong>
                </div>
                <div><strong>Nội dung:</strong> {transferContent}</div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Nút xác nhận thanh toán & đặt món (ẩn khi đã ngoài giờ nhận đơn) */}
      {!disabled && (
        <div
          style={{
            paddingTop: '1.1rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}
        >
          <Button
            type="submit"
            variant="accent"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting}
            style={{ width: '100%' }}
            icon={<CheckCircle2 size={20} />}
          >
            Xác nhận đặt món • {formatCurrency(totalPrice)}
          </Button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              fontSize: '0.825rem',
              color: 'var(--text-muted)'
            }}
          >
            <ShieldCheck size={15} color="var(--status-ready)" />
            <span>Đơn hàng sẽ được chuyển trực tiếp xuống gian bếp ngay sau khi xác nhận</span>
          </div>
        </div>
      )}
    </form>
  );
}
