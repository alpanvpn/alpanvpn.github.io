import React, { useEffect, useState } from 'react';
import { ALPAN_CONFIG } from '../data/alpanData';
import { preloadAlpanAssets } from '../three/assetPreloader';

interface PreloaderProps {
  onReady: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ onReady }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const MIN_DURATION = 2000;
    const MAX_WAIT = 3200;

    const minTimerPromise = new Promise<void>((resolve) => {
      window.setTimeout(resolve, MIN_DURATION);
    });

    const assetsWithCapPromise = Promise.race([
      preloadAlpanAssets().then(() => undefined),
      new Promise<void>((resolve) => window.setTimeout(resolve, MAX_WAIT)),
    ]);

    Promise.all([minTimerPromise, assetsWithCapPromise]).then(() => {
      if (!mounted) return;
      setExiting(true);
      window.setTimeout(() => {
        if (mounted) onReady();
      }, 380);
    });

    return () => {
      mounted = false;
    };
  }, [onReady]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#010102] transition-all duration-400 ease-out ${
        exiting ? 'pointer-events-none scale-[1.04] opacity-0 blur-xl' : 'opacity-100'
      }`}
      aria-label="Загрузка ALPAN"
    >
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* Subtle circular glow */}
        <div
          className="pointer-events-none absolute inset-0 rounded-full opacity-35 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,18,62,0.25) 55%, transparent 78%)',
          }}
        />

        {/* Circular loading ring */}
        <svg
          className="preloader-ring-spin absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="2.4"
          />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="url(#alpanRingGrad)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="96 185"
          />
          <defs>
            <linearGradient id="alpanRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="rgba(255,255,255,0.65)" />
              <stop offset="100%" stopColor="#FF123E" />
            </linearGradient>
          </defs>
        </svg>

        {/* Pure white ALPAN logo */}
        <img
          src={ALPAN_CONFIG.logoPath}
          alt="ALPAN"
          className="relative z-10 h-12 w-12 object-contain brightness-0 invert drop-shadow-[0_0_18px_rgba(255,255,255,0.45)]"
        />
      </div>
    </div>
  );
};
