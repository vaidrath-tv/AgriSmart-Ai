import React, { useEffect, useRef, useState } from 'react';

interface WaterTankWaveProps {
  levelPct: number | null;
  offline?: boolean;
  className?: string;
}

/**
 * Water tank visual with a smoothly rising fill and gentle moving wave surface.
 * Uses GPU-composited transform animations only.
 */
export const WaterTankWave: React.FC<WaterTankWaveProps> = ({
  levelPct,
  offline = false,
  className = 'w-14 h-14',
}) => {
  const safeLevel = offline || levelPct === null ? 0 : Math.max(0, Math.min(100, levelPct));
  const fillColor =
    offline || levelPct === null
      ? '#94a3b8'
      : safeLevel < 15
        ? '#dc2626'
        : safeLevel < 35
          ? '#d97706'
          : '#0284c7';
  const backWaveColor =
    offline || levelPct === null
      ? '#cbd5e1'
      : safeLevel < 15
        ? '#f87171'
        : safeLevel < 35
          ? '#fbbf24'
          : '#38bdf8';

  const topOffsetPct = 100 - safeLevel;

  return (
    <div
      className={`relative rounded-xl border-2 border-[#CBD8C9] bg-[#F1F5F0] overflow-hidden shrink-0 ${className}`}
      aria-label={offline || levelPct === null ? 'Tank level unavailable' : `Tank level ${Math.round(safeLevel)}%`}
    >
      {/* Subtle tank glass measurement ticks */}
      <div className="absolute right-1 top-[25%] w-1.5 h-px bg-[#9EB29C]/70 z-10 pointer-events-none" />
      <div className="absolute right-1 top-[50%] w-2 h-px bg-[#9EB29C]/80 z-10 pointer-events-none" />
      <div className="absolute right-1 top-[75%] w-1.5 h-px bg-[#9EB29C]/70 z-10 pointer-events-none" />

      {/* Rising water container */}
      <div
        className="absolute inset-x-0 bottom-0 h-full will-change-transform"
        style={{
          transform: `translate3d(0, ${topOffsetPct}%, 0)`,
          transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Back wave */}
        {safeLevel > 0 && (
          <div className="absolute -top-[7px] left-0 w-[200%] h-[10px] as-wave-track-slow opacity-70">
            <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0 6 Q 15 0, 30 6 T 60 6 T 90 6 T 120 6 L120 12 L0 12 Z"
                fill={backWaveColor}
              />
            </svg>
          </div>
        )}
        {/* Front wave */}
        {safeLevel > 0 && (
          <div className="absolute -top-[6px] left-0 w-[200%] h-[9px] as-wave-track">
            <svg viewBox="0 0 120 12" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0 6 Q 15 1, 30 6 T 60 6 T 90 6 T 120 6 L120 12 L0 12 Z"
                fill={fillColor}
              />
            </svg>
          </div>
        )}
        <div className="w-full h-full" style={{ backgroundColor: fillColor }} />
      </div>
    </div>
  );
};

interface PumpPipeFlowProps {
  running: boolean;
  labelActive: string;
  labelIdle: string;
}

/**
 * Horizontal irrigation pipe with animated water drops flowing only while pump is ON.
 */
export const PumpPipeFlow: React.FC<PumpPipeFlowProps> = ({
  running,
  labelActive,
  labelIdle,
}) => {
  return (
    <div className="flex items-center gap-2.5 w-full">
      <div
        className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-300 ${
          running
            ? 'bg-emerald-100 border-emerald-300 text-[#143D22]'
            : 'bg-[#F1F5F0] border-[#DCE5DA] text-[#6E7F74]'
        }`}
        aria-hidden="true"
      >
        <span
          className={`w-2.5 h-2.5 rounded-full transition-colors ${
            running ? 'bg-emerald-600 animate-pulse' : 'bg-slate-400'
          }`}
        />
      </div>

      {/* Pipe track */}
      <div className="relative flex-1 h-4 rounded-full bg-[#E8EFE7] border border-[#CBD8C9] overflow-hidden">
        {/* Static inner stream glow when running */}
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: running ? 1 : 0,
            background: 'linear-gradient(90deg, rgba(14,165,233,0.18), rgba(2,132,199,0.28), rgba(14,165,233,0.18))',
          }}
        />

        {/* Animated water droplets ONLY while pump is ON */}
        {running &&
          [0, 0.36, 0.72, 1.08].map((delay, i) => (
            <span
              key={i}
              className="as-pipe-drop absolute top-1/2 -mt-[4px] left-0 w-3 h-2 rounded-full bg-sky-600/90"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
      </div>

      <span
        className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
          running ? 'text-sky-800' : 'text-[#5E7064]'
        }`}
      >
        {running ? labelActive : labelIdle}
      </span>
    </div>
  );
};

interface SoilMoistureGaugeProps {
  valuePct: number | null;
  targetMin: number;
  targetMax: number;
  offline?: boolean;
}

/**
 * Compact radial semicircle soil moisture gauge that sweeps smoothly to its value.
 */
export const SoilMoistureGauge: React.FC<SoilMoistureGaugeProps> = ({
  valuePct,
  targetMin,
  targetMax,
  offline = false,
}) => {
  const safeVal = offline || valuePct === null ? 0 : Math.max(0, Math.min(100, valuePct));
  const radius = 30;
  const circumference = Math.PI * radius; // semicircle length
  const dashOffset = circumference * (1 - safeVal / 100);

  const strokeColor =
    offline || valuePct === null
      ? '#cbd5e1'
      : safeVal < Math.max(15, targetMin - 10) || safeVal > targetMax + 15
        ? '#dc2626'
        : safeVal < targetMin || safeVal > targetMax
          ? '#d97706'
          : '#1E5631';

  return (
    <svg viewBox="0 0 80 46" className="w-20 h-11 shrink-0" aria-hidden="true">
      {/* Track arc */}
      <path
        d="M 10 40 A 30 30 0 0 1 70 40"
        fill="none"
        stroke="#E4ECE2"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Active sweeping arc */}
      <path
        d="M 10 40 A 30 30 0 0 1 70 40"
        fill="none"
        stroke={strokeColor}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={{
          transition: 'stroke-dashoffset 680ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
        }}
      />
      {/* Target min indicator dot */}
      {(() => {
        const angleRad = Math.PI * (1 - Math.max(0, Math.min(100, targetMin)) / 100);
        const cx = 40 + radius * Math.cos(angleRad);
        const cy = 40 - radius * Math.sin(angleRad);
        return <circle cx={cx} cy={cy} r="2.6" fill="#143D22" stroke="#ffffff" strokeWidth="1" />;
      })()}
    </svg>
  );
};

interface CropHealthPlantProps {
  moisturePct: number | null;
  targetMin: number;
  offline?: boolean;
  sizeClassName?: string;
}

/**
 * Small SVG plant that smoothly shifts between fresh & upright and droopy based on soil moisture.
 */
export const CropHealthPlant: React.FC<CropHealthPlantProps> = ({
  moisturePct,
  targetMin,
  offline = false,
  sizeClassName = 'w-14 h-14',
}) => {
  const isCritical = !offline && moisturePct !== null && moisturePct < Math.max(15, targetMin - 10);
  const isThirsty = !offline && moisturePct !== null && moisturePct < targetMin && !isCritical;

  const leafColor = offline || moisturePct === null
    ? '#94a3b8'
    : isCritical
      ? '#b45309'
      : isThirsty
        ? '#65a30d'
        : '#1E5631';

  const stemColor = offline || moisturePct === null
    ? '#64748b'
    : isCritical
      ? '#92400e'
      : '#143D22';

  const leftLeafRotate = isCritical ? 38 : isThirsty ? 18 : 0;
  const rightLeafRotate = isCritical ? -38 : isThirsty ? -18 : 0;
  const topTilt = isCritical ? 14 : isThirsty ? 6 : 0;

  return (
    <div
      className={`rounded-xl bg-[#F4F7F3] border border-[#DCE5DA] flex items-end justify-center p-1 shrink-0 ${sizeClassName}`}
      title={
        offline || moisturePct === null
          ? 'Waiting for moisture reading'
          : isCritical
            ? 'Dry — plant drooping'
            : isThirsty
              ? 'Slightly thirsty'
              : 'Healthy & hydrated'
      }
    >
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        {/* Soil mound */}
        <path d="M12 56 Q 32 46 52 56 L52 60 L12 60 Z" fill="#8C6D46" opacity="0.88" />
        {/* Plant group */}
        <g
          className={!isCritical && !offline && moisturePct !== null ? 'as-plant-sway' : ''}
          style={{
            transformOrigin: '32px 52px',
            transform: `rotate(${topTilt}deg)`,
            transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Stem */}
          <path
            d="M32 52 Q 32 34 32 22"
            fill="none"
            stroke={stemColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            style={{ transition: 'stroke 400ms ease' }}
          />
          {/* Left leaf */}
          <g
            style={{
              transformOrigin: '31px 38px',
              transform: `rotate(-${leftLeafRotate}deg)`,
              transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <path
              d="M31 38 C 20 35, 13 28, 13 20 C 22 20, 29 27, 31 38 Z"
              fill={leafColor}
              style={{ transition: 'fill 400ms ease' }}
            />
          </g>
          {/* Right leaf */}
          <g
            style={{
              transformOrigin: '33px 34px',
              transform: `rotate(${rightLeafRotate}deg)`,
              transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <path
              d="M33 34 C 44 31, 51 24, 51 16 C 42 16, 35 23, 33 34 Z"
              fill={leafColor}
              style={{ transition: 'fill 400ms ease' }}
            />
          </g>
          {/* Crown sprout */}
          <ellipse
            cx="32"
            cy="18"
            rx="4.2"
            ry="6.5"
            fill={isCritical ? '#d97706' : '#3E8E41'}
            style={{
              opacity: offline || moisturePct === null ? 0.5 : 1,
              transition: 'fill 400ms ease, opacity 400ms ease',
            }}
          />
        </g>
      </svg>
    </div>
  );
};

interface AnimatedCountUpProps {
  end: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Counts up smoothly when scrolled into view using IntersectionObserver.
 * Content remains visible at all times even if observers or reduced motion trigger.
 */
export const AnimatedCountUp: React.FC<AnimatedCountUpProps> = ({
  end,
  suffix = '',
  prefix = '',
  durationMs = 680,
  className = '',
}) => {
  const [display, setDisplay] = useState<number>(end);
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setDisplay(end);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (!visible || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        observer.disconnect();

        const startTime = performance.now();
        const step = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / durationMs);
          // Ease out cubic
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(end * eased));
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            setDisplay(end);
          }
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [end, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

export const WeatherSkeleton: React.FC = () => (
  <div className="space-y-3 py-2" aria-label="Loading weather forecast">
    <div className="h-14 rounded-lg bg-[#E9EFE8] as-skeleton" />
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 rounded-lg bg-[#E9EFE8] as-skeleton" />
      ))}
    </div>
  </div>
);

export const DashboardLoadingSkeleton: React.FC = () => (
  <div className="w-full max-w-5xl mx-auto px-6 py-8 space-y-5" aria-hidden="true">
    <div className="h-10 w-56 rounded-lg bg-[#E4ECE2] as-skeleton" />
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 h-44 rounded-xl bg-[#E4ECE2] as-skeleton" />
      <div className="lg:col-span-5 h-44 rounded-xl bg-[#E4ECE2] as-skeleton" />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-28 rounded-xl bg-[#E4ECE2] as-skeleton" />
      ))}
    </div>
  </div>
);
