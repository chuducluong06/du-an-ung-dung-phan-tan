import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FileSpreadsheet,
  CloudUpload,
  CheckCircle2,
  Copy,
  Check,
  Send,
  Sparkles,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Zap
} from 'lucide-react';
import Button from '../Button';
import {
  GOOGLE_APPS_SCRIPT_CODE,
  getSheetsConfig,
  saveSheetsConfig,
  testSheetsWebhook,
  syncOrdersBatchToSheets
} from '../../services/sheetsSyncService';

export default function SheetsSyncModal({
  isOpen,
  onClose,
  orders = [],
  onToast,
  onConfigSaved
}) {
  const [config, setConfig] = useState({
    enabled: false,
    webhookUrl: '',
    syncOnCreate: true,
    syncOnStatusChange: true,
    lastSyncAt: null,
    lastSyncStatus: '',
    lastSyncMessage: ''
  });
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncingBatch, setSyncingBatch] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setFeedback(null);
    setLoadingConfig(true);

    getSheetsConfig()
      .then((data) => {
        if (active && data) {
          setConfig((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {
        // Giữ cấu hình mặc định nếu API chưa phản hồi
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!copiedCode) return;
    const timer = setTimeout(() => setCopiedCode(false), 2200);
    return () => clearTimeout(timer);
  }, [copiedCode]);

  if (!isOpen) return null;

  const handleUrlChange = (e) => {
    const nextUrl = e.target.value;
    setConfig((prev) => ({
      ...prev,
      webhookUrl: nextUrl,
      // Tự bật đồng bộ khi người dùng vừa dán đường dẫn Apps Script hợp lệ
      enabled: nextUrl.trim().startsWith('http') && !prev.webhookUrl.trim() ? true : prev.enabled
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const nextPayload = {
        ...config,
        enabled: config.webhookUrl.trim() ? config.enabled : false
      };
      const saved = await saveSheetsConfig(nextPayload);
      setConfig((prev) => ({ ...prev, ...saved }));
      setFeedback({
        ok: true,
        text: saved.enabled
          ? 'Đã bật tự động bắn đơn về Google Sheets ngay khi thanh toán!'
          : 'Đã lưu cấu hình đồng bộ Google Sheets.'
      });
      onConfigSaved && onConfigSaved(saved);
      onToast && onToast('Đã lưu cấu hình đồng bộ Google Sheets!');
    } catch (err) {
      setFeedback({ ok: false, text: err?.message || 'Không thể lưu cấu hình.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const res = await testSheetsWebhook(config.webhookUrl);
      setFeedback({ ok: true, text: res?.message || 'Kết nối Google Sheets thành công!' });
    } catch (err) {
      setFeedback({ ok: false, text: err?.message || 'Không thể kết nối tới Web App URL.' });
    } finally {
      setTesting(false);
    }
  };

  const handleSyncAllNow = async () => {
    setSyncingBatch(true);
    setFeedback(null);
    try {
      if (config.webhookUrl.trim()) {
        const saved = await saveSheetsConfig({ ...config, enabled: true });
        setConfig((prev) => ({ ...prev, ...saved }));
        onConfigSaved && onConfigSaved(saved);
      }
      const res = await syncOrdersBatchToSheets(orders, config.webhookUrl);
      const msg = res?.message || `Đã đẩy ${orders.length} đơn sang Google Sheets!`;
      setFeedback({ ok: true, text: msg });
      setConfig((prev) => ({
        ...prev,
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: 'ok',
        lastSyncMessage: msg
      }));
      onToast && onToast(msg);
    } catch (err) {
      setFeedback({ ok: false, text: err?.message || 'Không thể đồng bộ đơn lên Google Sheets.' });
    } finally {
      setSyncingBatch(false);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard?.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedCode(true);
    } catch {
      setShowScriptCode(true);
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(1, 50, 48, 0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1060
      }}
    >
      <div
        className="fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '640px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border)'
        }}
      >
        {/* Header cố định không che nội dung */}
        <div
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--white)',
            padding: '1.1rem 1.4rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                backgroundColor: 'var(--accent)',
                padding: '0.45rem',
                borderRadius: 'var(--radius-sm)',
                display: 'flex'
              }}
            >
              <FileSpreadsheet size={20} color="var(--white)" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.12rem', fontWeight: '800', lineHeight: '1.2' }}>
                Tự Động Đẩy Đơn Lên Google Sheets
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#b5c9c7' }}>
                Bấm Thanh toán / Xác nhận đặt món xong → data bắn thẳng về Google Sheets ngay lập tức
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{
              color: 'var(--white)',
              padding: '0.35rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'rgba(255, 255, 255, 0.1)'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Nội dung cuộn độc lập bên dưới header */}
        <div
          style={{
            padding: '1.25rem 1.4rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.05rem',
            overflowY: 'auto'
          }}
        >
          {/* Cấu hình Webhook Google Sheets */}
          <form
            onSubmit={handleSave}
            style={{
              border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '1.05rem 1.15rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Zap size={17} color="var(--accent)" />
                <span style={{ fontWeight: '800', color: 'var(--primary)', fontSize: '0.96rem' }}>
                  Kết nối Google Apps Script Realtime
                </span>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: 'pointer',
                  padding: '0.25rem 0.65rem',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: config.enabled
                    ? 'rgba(22, 163, 74, 0.12)'
                    : 'var(--background)',
                  border: `1px solid ${config.enabled ? 'var(--status-ready)' : 'var(--border)'}`,
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  color: config.enabled ? 'var(--status-ready)' : 'var(--text-muted)'
                }}
              >
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
                  style={{ width: '15px', height: '15px', accentColor: 'var(--status-ready)' }}
                />
                <span>{config.enabled ? 'Đang bật tự động' : 'Đang tắt'}</span>
              </label>
            </div>

            <div>
              <label
                htmlFor="sheets-webhook-url"
                style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.3rem' }}
              >
                Google Apps Script Web App URL
              </label>
              <input
                id="sheets-webhook-url"
                type="url"
                value={config.webhookUrl}
                disabled={loadingConfig}
                onChange={handleUrlChange}
                placeholder="https://script.google.com/macros/s/.../exec"
                style={{
                  width: '100%',
                  padding: '0.58rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1.5px solid var(--border)',
                  outline: 'none',
                  fontSize: '0.86rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem', color: 'var(--primary)' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={config.syncOnCreate}
                  onChange={(e) => setConfig((prev) => ({ ...prev, syncOnCreate: e.target.checked }))}
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span><strong>Bắn thẳng ngay lập tức</strong> khi bấm Thanh toán / Xác nhận đặt món</span>
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={config.syncOnStatusChange}
                  onChange={(e) => setConfig((prev) => ({ ...prev, syncOnStatusChange: e.target.checked }))}
                  style={{ accentColor: 'var(--accent)' }}
                />
                <span>Tự cập nhật trạng thái đơn trên Google Sheets khi bếp nhận nấu / hoàn thành</span>
              </label>
            </div>

            {config.lastSyncAt && (
              <div
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--background)',
                  padding: '0.45rem 0.7rem',
                  borderRadius: 'var(--radius-sm)'
                }}
              >
                Đồng bộ gần nhất ({new Date(config.lastSyncAt).toLocaleTimeString('vi-VN')}):{' '}
                <strong style={{ color: 'var(--primary)' }}>{config.lastSyncMessage}</strong>
              </div>
            )}

            {feedback && (
              <div
                className="fade-in"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.6rem 0.8rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: feedback.ok ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.08)',
                  border: `1px solid ${feedback.ok ? 'var(--status-ready)' : 'var(--status-cancelled)'}`,
                  color: feedback.ok ? 'var(--status-ready)' : 'var(--status-cancelled)',
                  fontSize: '0.82rem',
                  fontWeight: '600'
                }}
              >
                {feedback.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>{feedback.text}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <Button type="submit" variant="accent" size="sm" loading={saving}>
                Lưu & Bật tự động
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={testing}
                disabled={!config.webhookUrl.trim()}
                icon={<Send size={14} />}
                onClick={handleTest}
              >
                Kiểm tra kết nối
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={syncingBatch}
                disabled={!config.webhookUrl.trim() || orders.length === 0}
                icon={<CloudUpload size={14} />}
                onClick={handleSyncAllNow}
              >
                Đẩy {orders.length} đơn hiện có lên Sheet
              </Button>
            </div>
          </form>

          {/* Code.gs mẫu dán vào Google Sheets */}
          <div
            style={{
              backgroundColor: 'rgba(1, 50, 48, 0.03)',
              border: '1px dashed var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '0.95rem 1.1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: '800', color: 'var(--primary)', fontSize: '0.9rem' }}>
                <Sparkles size={16} color="var(--accent)" />
                <span>Cài đặt Google Sheets tự động (Code.gs)</span>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  icon={copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  onClick={handleCopyScript}
                >
                  {copiedCode ? 'Đã sao chép Code.gs' : 'Sao chép Code.gs'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={showScriptCode ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  onClick={() => setShowScriptCode((prev) => !prev)}
                >
                  {showScriptCode ? 'Ẩn mã' : 'Xem mã'}
                </Button>
              </div>
            </div>

            <ol style={{ margin: '0 0 0.4rem 1.15rem', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.55' }}>
              <li>Mở Google Sheets của quán → <strong>Extensions (Tiện ích mở rộng)</strong> → <strong>Apps Script</strong>.</li>
              <li>Bấm <strong>Sao chép Code.gs</strong> ở trên, dán đè vào khung code và lưu lại.</li>
              <li>Bấm <strong>Deploy → New deployment → Web app</strong> (chọn <em>Who has access: Anyone</em>), rồi dán URL nhận được vào ô phía trên và bấm <strong>Lưu &amp; Bật tự động</strong>.</li>
            </ol>

            {showScriptCode && (
              <pre
                style={{
                  marginTop: '0.65rem',
                  backgroundColor: '#0f1f1e',
                  color: '#e5f2f0',
                  padding: '0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.73rem',
                  lineHeight: '1.45',
                  maxHeight: '210px',
                  overflow: 'auto',
                  fontFamily: 'Consolas, monospace'
                }}
              >
                {GOOGLE_APPS_SCRIPT_CODE}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
