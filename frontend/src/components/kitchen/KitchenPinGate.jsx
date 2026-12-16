import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowLeft, Delete, AlertCircle } from 'lucide-react';
import Button from '../Button';
import { USE_MOCK, apiRequest } from '../../services/api';
import {
  KITCHEN_LOCK_EVENT,
  getTodayDateKey,
  isKitchenUnlockedToday,
  saveKitchenSession,
  clearKitchenAuthSession
} from '../../services/kitchenAuthService';

const EXPECTED_PIN = String(import.meta.env.VITE_KITCHEN_PIN || '1706').trim();

export function lockKitchenSession() {
  clearKitchenAuthSession();
}

export default function KitchenPinGate({ children }) {
  const [unlocked, setUnlocked] = useState(() => isKitchenUnlockedToday(USE_MOCK));
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const verifyPin = async (candidate) => {
    const cleaned = String(candidate || '').trim();
    if (!cleaned || verifying) return false;

    if (USE_MOCK) {
      if (cleaned === EXPECTED_PIN) {
        saveKitchenSession({
          token: '',
          day: getTodayDateKey(),
          mode: 'mock'
        });
        setUnlocked(true);
        setError('');
        return true;
      }
      setError('Mã PIN chưa đúng. Vui lòng thử lại.');
      setPin('');
      setShakeKey((k) => k + 1);
      return false;
    }

    setVerifying(true);
    setError('');
    try {
      const data = await apiRequest('/auth/kitchen/login', {
        method: 'POST',
        body: JSON.stringify({ pin: cleaned })
      });
      saveKitchenSession({
        token: data?.token || '',
        day: data?.day || getTodayDateKey(),
        expiresAt: data?.expiresAt || null,
        mode: 'backend'
      });
      setUnlocked(true);
      setError('');
      return true;
    } catch (err) {
      setError(err?.message || 'Mã PIN chưa đúng. Vui lòng thử lại.');
      setPin('');
      setShakeKey((k) => k + 1);
      return false;
    } finally {
      setVerifying(false);
    }
  };

  const handleDigit = (digit) => {
    if (verifying || pin.length >= EXPECTED_PIN.length) return;
    const next = `${pin}${digit}`;
    setPin(next);
    if (error) setError('');
    if (next.length === EXPECTED_PIN.length) {
      verifyPin(next);
    }
  };

  const handleBackspace = () => {
    if (verifying) return;
    setPin((prev) => prev.slice(0, -1));
    if (error) setError('');
  };

  useEffect(() => {
    const handleLock = () => {
      setUnlocked(false);
      setPin('');
      setError('');
    };
    window.addEventListener(KITCHEN_LOCK_EVENT, handleLock);
    return () => window.removeEventListener(KITCHEN_LOCK_EVENT, handleLock);
  }, []);

  // Kiểm tra nhanh phiên Bearer token với Backend khi mở lại trang (chế độ Production/Docker)
  useEffect(() => {
    if (USE_MOCK || !unlocked) return undefined;
    let active = true;
    apiRequest('/auth/kitchen/verify').catch((err) => {
      if (active && err?.status === 401) {
        clearKitchenAuthSession();
      }
    });
    return () => {
      active = false;
    };
  }, [unlocked]);

  // Tự động khóa ngay khi đồng hồ bước sang 24:00 (00:00 ngày mới)
  useEffect(() => {
    if (!unlocked) return undefined;

    const checkMidnightRollover = () => {
      if (!isKitchenUnlockedToday(USE_MOCK)) {
        lockKitchenSession();
      }
    };

    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      100
    );
    const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

    const midnightTimer = setTimeout(checkMidnightRollover, msUntilMidnight);
    const periodicTimer = setInterval(checkMidnightRollover, 30000);
    window.addEventListener('focus', checkMidnightRollover);
    document.addEventListener('visibilitychange', checkMidnightRollover);

    return () => {
      clearTimeout(midnightTimer);
      clearInterval(periodicTimer);
      window.removeEventListener('focus', checkMidnightRollover);
      document.removeEventListener('visibilitychange', checkMidnightRollover);
    };
  }, [unlocked]);

  // Lắng nghe bàn phím trực tiếp khi màn hình đang khóa
  useEffect(() => {
    if (unlocked) return undefined;

    const handleKeyDown = (e) => {
      if (verifying) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        verifyPin(pin);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [unlocked, pin, verifying, error]);

  if (unlocked) {
    return children;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    verifyPin(pin);
  };

  return (
    <div
      className="fade-in"
      style={{
        minHeight: '62vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem 0'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid rgba(182, 131, 58, 0.35)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #0D332E 0%, #07221E 100%)',
            color: 'var(--white)',
            padding: '1.6rem 1.5rem 1.3rem',
            textAlign: 'center'
          }}
        >
          <img
            src="/logo-bep-tay-bac.png"
            alt="Logo Bếp Tây Bắc"
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              border: '2px solid rgba(182, 131, 58, 0.75)',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
              objectFit: 'cover',
              display: 'block',
              margin: '0 auto 0.8rem'
            }}
          />
          <h1 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '0.3rem' }}>
            Khu Vực Nhân Viên Bếp
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#BED0CD' }}>
            Nhập mã PIN {EXPECTED_PIN.length} số để mở Màn hình Bếp
          </p>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              backgroundColor: 'rgba(255, 253, 249, 0.08)',
              border: '1px solid rgba(182, 131, 58, 0.45)',
              color: '#E7BA73',
              fontSize: '0.72rem',
              fontWeight: '700',
              borderRadius: 'var(--radius-full)',
              padding: '0.22rem 0.7rem',
              marginTop: '0.6rem'
            }}
          >
            <Clock size={12} />
            <span>Tự khóa lúc 24:00</span>
          </div>
        </div>

        <div className="brocade-strip" aria-hidden="true" />

        <form onSubmit={handleSubmit} style={{ padding: '1.5rem 1.6rem 1.25rem' }}>
          {/* 4 ô hiển thị PIN */}
          <div
            key={shakeKey}
            className={error ? 'pin-shake' : ''}
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '0.75rem',
              marginBottom: '0.75rem'
            }}
          >
            {Array.from({ length: EXPECTED_PIN.length }).map((_, idx) => {
              const filled = idx < pin.length;
              const isNext = !verifying && idx === pin.length && pin.length < EXPECTED_PIN.length;
              return (
                <div
                  key={idx}
                  style={{
                    width: '52px',
                    height: '58px',
                    borderRadius: '14px',
                    border: `2px solid ${
                      error
                        ? 'var(--status-cancelled)'
                        : filled
                        ? 'var(--accent)'
                        : isNext
                        ? 'var(--gold)'
                        : 'var(--border)'
                    }`,
                    backgroundColor: filled ? 'var(--accent-soft)' : 'var(--surface)',
                    boxShadow: !error && isNext ? '0 0 0 4px rgba(182, 131, 58, 0.15)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease'
                  }}
                >
                  {filled && (
                    <span
                      style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--primary)'
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.74rem',
              color: verifying ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: verifying ? '700' : '500',
              marginBottom: '0.9rem'
            }}
          >
            {verifying ? 'Đang xác thực...' : 'Có thể gõ trực tiếp bằng bàn phím'}
          </div>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                color: 'var(--status-cancelled)',
                backgroundColor: 'rgba(200, 30, 30, 0.08)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.45rem 0.7rem',
                fontSize: '0.82rem',
                fontWeight: '600',
                marginBottom: '0.85rem',
                textAlign: 'center'
              }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Bàn phím số cảm ứng */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '0.6rem',
              marginBottom: '1.1rem'
            }}
          >
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                className="pin-key"
                disabled={verifying}
                onClick={() => handleDigit(d)}
                style={{
                  height: '54px',
                  borderRadius: '14px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--white)',
                  color: 'var(--primary)',
                  fontWeight: '800',
                  fontSize: '1.2rem',
                  fontVariantNumeric: 'tabular-nums',
                  boxShadow: '0 2px 0 rgba(13, 51, 46, 0.08)',
                  opacity: verifying ? 0.6 : 1
                }}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              className="pin-key"
              disabled={verifying}
              onClick={handleBackspace}
              aria-label="Xóa số"
              style={{
                height: '54px',
                borderRadius: '14px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--text-muted)',
                boxShadow: '0 2px 0 rgba(13, 51, 46, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: verifying ? 0.6 : 1
              }}
            >
              <Delete size={19} />
            </button>
            <button
              type="button"
              className="pin-key"
              disabled={verifying}
              onClick={() => handleDigit('0')}
              style={{
                height: '54px',
                borderRadius: '14px',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--primary)',
                fontWeight: '800',
                fontSize: '1.2rem',
                fontVariantNumeric: 'tabular-nums',
                boxShadow: '0 2px 0 rgba(13, 51, 46, 0.08)',
                opacity: verifying ? 0.6 : 1
              }}
            >
              0
            </button>
            <Button
              type="submit"
              variant="accent"
              size="sm"
              loading={verifying}
              style={{ height: '54px', borderRadius: '14px' }}
            >
              Mở khóa
            </Button>
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.82rem',
              paddingTop: '0.7rem',
              borderTop: '1px dashed var(--border)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            <Link
              to="/menu"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                color: 'var(--primary)',
                fontWeight: '700'
              }}
            >
              <ArrowLeft size={14} /> Về Thực đơn
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
