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
    const starCount = isMobile ? 105 : 195;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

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
      const tintPick = Math.random();
      return {
        x: (Math.random() - 0.5) * width * 2,
        y: (Math.random() - 0.5) * height * 2.4,
        z: Math.random() * width + 1,
        twinkleOffset: Math.random() * Math.PI * 2,
        depthParallax: 0.08 + Math.random() * 0.18,
        tint: tintPick > 0.72 ? 'crimson' : tintPick > 0.56 ? 'rose' : 'white',
      };
    });

    let rafId = 0;
    const speed = prefersReduced ? 0 : 0.36;
    let frameTime = 0;
    let smoothScrollY = window.scrollY;
    let targetScrollY = window.scrollY;

    const onScroll = () => {
      targetScrollY = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const draw = () => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      frameTime += 0.022;
      // Smooth damped scroll parallax — background moves significantly slower than foreground
      smoothScrollY += (targetScrollY - smoothScrollY) * 0.085;

      if (nebulaLayerRef.current && !prefersReduced) {
        const nebulaOffsetY = -(smoothScrollY * 0.08) % 280;
        nebulaLayerRef.current.style.transform = `translate3d(0, ${nebulaOffsetY.toFixed(1)}px, 0)`;
      }

      // Clean dark clear preserving bright starlight trails subtly
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= speed;
        if (s.z <= 1) {
          s.z = width;
          s.x = (Math.random() - 0.5) * width * 2;
          s.y = (Math.random() - 0.5) * height * 2.4;
        }

        const parallaxShiftY = prefersReduced ? 0 : smoothScrollY * s.depthParallax;
        const projX = (s.x / s.z) * (width * 0.46) + cx;
        let projY = (s.y / s.z) * (height * 0.46) + cy - parallaxShiftY;

        // Wrap vertically across the viewport + margin so stars stay evenly distributed at any scroll depth
        const span = height + 40;
        projY = ((((projY + 20) % span) + span) % span) - 20;

        if (projX < -6 || projX > width + 6) continue;

        const depthFactor = Math.max(0, 1 - s.z / width);
        const twinkle = 0.78 + Math.sin(frameTime + s.twinkleOffset) * 0.22;
        const r = Math.max(0.6, depthFactor * 2.25);
        const alpha = Math.min(0.98, (0.28 + depthFactor * 0.85) * twinkle);

        ctx.beginPath();
        if (s.tint === 'crimson') {
          ctx.fillStyle = `rgba(255, 38, 82, ${alpha})`;
        } else if (s.tint === 'rose') {
          ctx.fillStyle = `rgba(255, 165, 190, ${alpha})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        }
        ctx.arc(projX, projY, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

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
      {/* Slow scroll-parallax atmospheric blurred crimson & indigo cosmic glow */}
      <div
        ref={nebulaLayerRef}
        className="pointer-events-none fixed -inset-y-48 inset-x-0 z-0 will-change-transform"
        aria-hidden="true"
      >
        <div
          className="absolute left-[10%] top-[10%] h-[480px] w-[480px] rounded-full blur-[125px]"
          style={{ background: 'rgba(225, 0, 48, 0.22)' }}
        />
        <div
          className="absolute right-[8%] top-[42%] h-[420px] w-[420px] rounded-full blur-[130px]"
          style={{ background: 'rgba(255, 18, 62, 0.14)' }}
        />
        <div
          className="absolute bottom-[6%] left-[32%] h-[360px] w-[520px] rounded-full blur-[140px]"
          style={{ background: 'rgba(130, 8, 42, 0.18)' }}
        />
      </div>
    </>
  );
};
