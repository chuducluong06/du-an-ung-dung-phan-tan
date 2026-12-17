import React, { useEffect, useRef } from 'react';
import { Utensils, Flame, Coffee, Soup, ChefHat, Sparkles } from 'lucide-react';

const FLOATING_ITEMS = [
  { Icon: Soup, left: '6%', top: '18%', size: 42, duration: '18s', delay: '0s', color: 'var(--primary)' },
  { Icon: Flame, left: '88%', top: '14%', size: 36, duration: '15s', delay: '-4s', color: 'var(--accent)' },
  { Icon: Utensils, left: '14%', top: '72%', size: 38, duration: '21s', delay: '-7s', color: 'var(--primary)' },
  { Icon: ChefHat, left: '82%', top: '68%', size: 44, duration: '19s', delay: '-2s', color: 'var(--primary)' },
  { Icon: Coffee, left: '48%', top: '84%', size: 34, duration: '17s', delay: '-9s', color: 'var(--accent)' },
  { Icon: Sparkles, left: '66%', top: '26%', size: 28, duration: '14s', delay: '-5s', color: 'var(--accent)' }
];

// Các biểu tượng ẩm thực Tây Bắc thu nhỏ vẽ vector sắc nét trên Canvas
const TAY_BAC_MOTIFS = [
  'com_lam',      // Ống cơm lam tre nứa
  'ot_cham_cheo', // Ớt rừng chẩm chéo
  'xien_nuong',   // Thịt xiên nướng / gác bếp
  'hoa_ban',      // Hoa ban Tây Bắc
  'xoi_ngu_sac',  // Bát xôi ngũ sắc
  'la_mac_mat'    // Lá mắc mật / mắc khén
];

function drawTayBacMotif(ctx, type, size) {
  switch (type) {
    case 'com_lam': {
      // Ống tre xanh & đầu cơm nếp trắng
      ctx.fillStyle = '#2f6f4e';
      ctx.beginPath();
      ctx.roundRect(-size * 0.75, -size * 0.32, size * 1.15, size * 0.64, size * 0.18);
      ctx.fill();
      ctx.fillStyle = '#fff9f0';
      ctx.beginPath();
      ctx.ellipse(size * 0.42, 0, size * 0.24, size * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#013230';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-size * 0.2, -size * 0.3);
      ctx.lineTo(-size * 0.2, size * 0.3);
      ctx.stroke();
      break;
    }

    case 'ot_cham_cheo': {
      // Quả ớt rừng Tây Bắc cong nhẹ màu đỏ cam + cuống xanh
      ctx.fillStyle = '#e63928';
      ctx.beginPath();
      ctx.moveTo(-size * 0.45, -size * 0.15);
      ctx.quadraticCurveTo(size * 0.15, -size * 0.45, size * 0.68, size * 0.35);
      ctx.quadraticCurveTo(0, size * 0.42, -size * 0.45, -size * 0.15);
      ctx.fill();
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-size * 0.45, -size * 0.15);
      ctx.lineTo(-size * 0.7, -size * 0.4);
      ctx.stroke();
      break;
    }

    case 'xien_nuong': {
      // Xiên thịt nướng / trâu gác bếp nóng hổi
      ctx.strokeStyle = '#b07d48';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-size * 0.85, 0);
      ctx.lineTo(size * 0.85, 0);
      ctx.stroke();

      const meatColors = ['#8c3b19', '#ff6a1f', '#7a2f12'];
      [-0.38, 0.04, 0.42].forEach((offset, i) => {
        ctx.fillStyle = meatColors[i];
        ctx.beginPath();
        ctx.roundRect(size * (offset - 0.16), -size * 0.26, size * 0.32, size * 0.52, size * 0.12);
        ctx.fill();
      });
      break;
    }

    case 'hoa_ban': {
      // Bông hoa ban 5 cánh đặc trưng núi rừng Tây Bắc
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.36, size * 0.2, size * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ff6a1f';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'xoi_ngu_sac': {
      // Bát xôi ngũ sắc thu nhỏ
      ctx.fillStyle = '#013230';
      ctx.beginPath();
      ctx.arc(0, size * 0.05, size * 0.58, 0, Math.PI);
      ctx.closePath();
      ctx.fill();

      // 3 chỏm xôi màu gấc - nghệ - lá cẩm
      const colors = ['#ff6a1f', '#eab308', '#9333ea'];
      [-0.24, 0, 0.24].forEach((dx, idx) => {
        ctx.fillStyle = colors[idx];
        ctx.beginPath();
        ctx.arc(size * dx, -size * 0.05, size * 0.22, Math.PI, 0);
        ctx.fill();
      });
      break;
    }

    case 'la_mac_mat':
    default: {
      // Lá mắc mật & hạt mắc khén
      ctx.fillStyle = '#1f6f54';
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.62, size * 0.3, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f3ebdd';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-size * 0.45, size * 0.1);
      ctx.lineTo(size * 0.45, -size * 0.1);
      ctx.stroke();
      break;
    }
  }
}

export default function AmbientBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarseOrNarrow =
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      window.innerWidth <= 768;
    if (prefersReduced || isCoarseOrNarrow) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = {
      x: width / 2,
      y: height / 2,
      targetX: width / 2,
      targetY: height / 2,
      active: false,
      lastTrailTime: 0
    };

    const particles = [];
    const ripples = [];

    const spawnParticles = (x, y, count, speedScale = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.55 + Math.random() * 1.9) * speedScale;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          size: 7 + Math.random() * 5,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.08,
          alpha: 0.9,
          decay: 0.013 + Math.random() * 0.012,
          motif: TAY_BAC_MOTIFS[Math.floor(Math.random() * TAY_BAC_MOTIFS.length)]
        });
      }
      if (particles.length > 75) {
        particles.splice(0, particles.length - 75);
      }
    };

    const handleMouseMove = (e) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.active = true;

      const now = performance.now();
      if (now - pointer.lastTrailTime > 75) {
        pointer.lastTrailTime = now;
        spawnParticles(e.clientX, e.clientY, 1, 0.55);
      }
    };

    const handleMouseLeave = () => {
      pointer.active = false;
    };

    const handlePointerDown = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;

      // Vòng sóng lan tỏa ấm áp khi nhấn chuột
      ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: 105,
        alpha: 0.42,
        colorPrefix: 'rgba(255, 106, 31, '
      });
      ripples.push({
        x,
        y,
        radius: 2,
        maxRadius: 68,
        alpha: 0.3,
        colorPrefix: 'rgba(1, 50, 48, '
      });

      // Bung các món Tây Bắc mini quanh điểm nhấn chuột
      spawnParticles(x, y, 8, 1.3);
    };

    const render = () => {
      if (document.hidden) {
        animationFrameId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Nội suy mượt cho vầng sáng bám chuột
      pointer.x += (pointer.targetX - pointer.x) * 0.12;
      pointer.y += (pointer.targetY - pointer.y) * 0.12;

      if (pointer.active) {
        const glow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          210
        );
        glow.addColorStop(0, 'rgba(255, 106, 31, 0.16)');
        glow.addColorStop(0.45, 'rgba(255, 158, 84, 0.07)');
        glow.addColorStop(1, 'rgba(243, 235, 221, 0)');

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 210, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vẽ vòng sóng nhấn chuột
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.09 + 1.1;
        r.alpha *= 0.93;

        if (r.alpha <= 0.015 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `${r.colorPrefix}${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Vẽ các hạt món ẩm thực Tây Bắc thu nhỏ
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.975;
        p.vy *= 0.975;
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0.015) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        drawTayBacMotif(ctx, p.motif, p.size);
        ctx.restore();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrameId) {
          window.cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      } else if (!animationFrameId) {
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (!document.hidden) {
      animationFrameId = window.requestAnimationFrame(render);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="ambient-bg" aria-hidden="true">
      {/* Các vầng sáng ấm dịu chuyển động chậm theo bảng màu thương hiệu */}
      <div className="ambient-blob ambient-blob-orange" />
      <div className="ambient-blob ambient-blob-teal" />
      <div className="ambient-blob ambient-blob-cream" />

      {/* Họa tiết nét mảnh ẩm thực trôi nhẹ như làn khói bếp */}
      {FLOATING_ITEMS.map(({ Icon, left, top, size, duration, delay, color }, idx) => (
        <div
          key={idx}
          className="ambient-float-icon"
          style={{
            left,
            top,
            color,
            animationDuration: duration,
            animationDelay: delay
          }}
        >
          <Icon size={size} strokeWidth={1.35} />
        </div>
      ))}

      {/* Lớp Canvas tương tác với các món Tây Bắc mini */}
      <canvas
        ref={canvasRef}
        className="ambient-canvas"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}
