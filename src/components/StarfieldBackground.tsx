import React, { useEffect, useRef } from 'react';

export const StarfieldBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nebulaLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const starCount = isMobile ? 80 : 145;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: starCount }, () => {
      const depth = 0.2 + Math.random() * 0.8; // 0.2 far, 1.0 near
      const angle = Math.random() * Math.PI * 2;
      const baseDrift = 0.03 + depth * 0.055; // спокойный медленный дрейф без резких рывков
      const tintPick = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: Math.cos(angle) * baseDrift,
        vy: Math.sin(angle) * baseDrift,
        radius: 0.55 + depth * 1.15,
        baseAlpha: 0.24 + depth * 0.58,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.45 + Math.random() * 0.9,
        depthParallax: 0.025 + depth * 0.065,
        hasGlow: depth > 0.82,
        tint: tintPick > 0.78 ? 'crimson' : tintPick > 0.6 ? 'rose' : 'white',
      };
    });

    let rafId = 0;
    let lastTime = performance.now();
    let smoothScrollY = window.scrollY;
    let targetScrollY = window.scrollY;

    const onScroll = () => {
      targetScrollY = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const draw = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;
      const tSec = now * 0.001;

      // Плавный и мягкий параллакс туманности при прокрутке
      smoothScrollY += (targetScrollY - smoothScrollY) * 0.075;
      if (nebulaLayerRef.current && !prefersReduced) {
        const nebulaOffsetY = -(smoothScrollY * 0.06) % 240;
        nebulaLayerRef.current.style.transform = `translate3d(0, ${nebulaOffsetY.toFixed(1)}px, 0)`;
      }

      // Полная чистая очистка — звёзды не оставляют прямых полос при прокрутке
      ctx.clearRect(0, 0, width, height);

      const pad = 16;
      const spanW = width + pad * 2;
      const spanH = height + pad * 2;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];

        if (!prefersReduced) {
          // Мягкий орбитально-дрейфовый полёт в разных направлениях
          const swayX = Math.sin(tSec * 0.25 + s.twinklePhase) * 0.018;
          const swayY = Math.cos(tSec * 0.21 + s.twinklePhase) * 0.018;
          s.x += (s.vx + swayX) * dt;
          s.y += (s.vy + swayY) * dt;

          if (s.x < -pad) s.x += spanW;
          if (s.x > width + pad) s.x -= spanW;
          if (s.y < -pad) s.y += spanH;
          if (s.y > height + pad) s.y -= spanH;
        }

        const parallaxY = prefersReduced ? 0 : smoothScrollY * s.depthParallax;
        const drawX = s.x;
        const drawY = ((((s.y - parallaxY + pad) % spanH) + spanH) % spanH) - pad;

        const twinkle = 0.72 + Math.sin(tSec * s.twinkleSpeed + s.twinklePhase) * 0.28;
        const alpha = Math.min(0.95, s.baseAlpha * twinkle);

        if (s.hasGlow) {
          ctx.beginPath();
          ctx.fillStyle =
            s.tint === 'crimson'
              ? `rgba(255, 32, 78, ${alpha * 0.16})`
              : s.tint === 'rose'
                ? `rgba(255, 165, 195, ${alpha * 0.14})`
                : `rgba(255, 255, 255, ${alpha * 0.14})`;
          ctx.arc(drawX, drawY, s.radius * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        if (s.tint === 'crimson') {
          ctx.fillStyle = `rgba(255, 48, 92, ${alpha})`;
        } else if (s.tint === 'rose') {
          ctx.fillStyle = `rgba(255, 185, 205, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        }
        ctx.arc(drawX, drawY, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />
      {/* Мягкий параллакс-слой космической туманности */}
      <div
        ref={nebulaLayerRef}
        className="pointer-events-none fixed -inset-y-48 inset-x-0 z-0 will-change-transform"
        aria-hidden="true"
      >
        <div
          className="absolute left-[10%] top-[10%] h-[460px] w-[460px] rounded-full blur-[130px]"
          style={{ background: 'rgba(225, 0, 48, 0.2)' }}
        />
        <div
          className="absolute right-[8%] top-[42%] h-[420px] w-[420px] rounded-full blur-[135px]"
          style={{ background: 'rgba(255, 18, 62, 0.13)' }}
        />
        <div
          className="absolute bottom-[6%] left-[32%] h-[360px] w-[520px] rounded-full blur-[145px]"
          style={{ background: 'rgba(130, 8, 42, 0.17)' }}
        />
      </div>
    </>
  );
};
