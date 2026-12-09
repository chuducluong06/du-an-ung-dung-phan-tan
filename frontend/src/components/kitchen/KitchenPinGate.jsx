import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ArrowLeft, Delete, AlertCircle } from 'lucide-react';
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

  if (unlocked) {
    return children;
  }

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
          maxWidth: '390px',
          backgroundColor: 'var(--white)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #0D332E 0%, #07221E 100%)',
            color: 'var(--white)',
            padding: '1.4rem 1.5rem',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #E2622D 0%, #BA4214 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.75rem',
              boxShadow: '0 4px 14px rgba(217, 83, 30, 0.35)'
            }}
          >
            <Lock size={22} color="var(--white)" />
          </div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.25rem' }}>
            Khu Vực Nhân Viên Bếp
          </h1>
          <p style={{ fontSize: '0.82rem', color: '#BED0CD' }}>
            Nhập mã PIN {EXPECTED_PIN.length} số để mở Màn hình Bếp (tự khóa lúc 24:00)
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '1.35rem 1.5rem' }}>
          {/* Ô chấm hiển thị PIN */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '0.65rem',
              marginBottom: '0.9rem'
            }}
          >
            {Array.from({ length: EXPECTED_PIN.length }).map((_, idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  style={{
                    width: '42px',
                    height: '46px',
                    borderRadius: 'var(--radius-sm)',
                    border: `2px solid ${
                      error
                        ? 'var(--status-cancelled)'
                        : filled
                        ? 'var(--accent)'
                        : 'var(--border)'
                    }`,
                    backgroundColor: filled ? 'var(--accent-soft)' : 'var(--background)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.35rem',
                    fontWeight: '900',
                    color: 'var(--primary)'
                  }}
                >
                  {filled ? '•' : ''}
                </div>
              );
            })}
          </div>

          {/* Hỗ trợ gõ bàn phím trực tiếp */}
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            disabled={verifying}
            value={pin}
            maxLength={EXPECTED_PIN.length}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, EXPECTED_PIN.length);
              setPin(digits);
              if (error) setError('');
              if (digits.length === EXPECTED_PIN.length) {
                verifyPin(digits);
              }
            }}
            aria-label="Nhập mã PIN bếp"
            placeholder="Nhập PIN..."
            style={{
              width: '100%',
              padding: '0.5rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1.5px solid var(--border)',
              textAlign: 'center',
              letterSpacing: '4px',
              fontWeight: '700',
              marginBottom: '0.75rem'
            }}
          />

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
                color: 'var(--status-cancelled)',
                fontSize: '0.82rem',
                fontWeight: '600',
                marginBottom: '0.75rem',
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
              gap: '0.5rem',
              marginBottom: '1rem'
            }}
          >
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                disabled={verifying}
                onClick={() => handleDigit(d)}
                style={{
                  padding: '0.68rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  backgroundColor: 'var(--background)',
                  color: 'var(--primary)',
                  fontWeight: '800',
                  fontSize: '1.05rem',
                  opacity: verifying ? 0.6 : 1
                }}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              disabled={verifying}
              onClick={handleBackspace}
              aria-label="Xóa số"
              style={{
                padding: '0.68rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--white)',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Delete size={18} />
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => handleDigit('0')}
              style={{
                padding: '0.68rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--background)',
                color: 'var(--primary)',
                fontWeight: '800',
                fontSize: '1.05rem'
              }}
            >
              0
            </button>
            <Button type="submit" variant="accent" size="sm" loading={verifying} style={{ height: '100%' }}>
              Mở khóa
            </Button>
          </div>

          <div
            style={{
              textAlign: 'center',
              fontSize: '0.82rem',
              paddingTop: '0.65rem',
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
