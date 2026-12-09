const SOUND_PREF_KEY = 'bep_tay_bac_sound_enabled';

export function isKitchenSoundEnabled() {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setKitchenSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Bỏ qua lỗi localStorage
  }
}

/**
 * Phát chuông báo 2 nốt dịu tai ("Ding-Dong") bằng Web Audio API khi có đơn mới nhảy về Bếp.
 */
export function playNewOrderChime() {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq, startAt, duration, peakGain = 0.18) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.02);
    };

    // Hai nốt E5 -> A5 thanh thoát kiểu chuông quầy bếp
    playTone(659.25, now, 0.22, 0.16);
    playTone(880.0, now + 0.16, 0.36, 0.18);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 700);
  } catch {
    // Trình duyệt chưa cho phát âm thanh nếu người dùng chưa tương tác trang
  }
}
