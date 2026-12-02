'use client';

import { useEffect, useRef, useState } from 'react';

const DURATION = 1800;
const NUMBER_PATTERN = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/s;

function format(n: number, decimals: number, grouped: boolean) {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouped,
  });
}

/** 数值进入视口后从 0 滚动到目标值，保留前后缀文本 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    const match = value.match(NUMBER_PATTERN);
    if (!el || !match?.[2]) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const [, prefix = '', raw, suffix = ''] = match;
    if (!raw) return;
    const target = Number(raw.replaceAll(',', ''));
    const decimals = raw.split('.')[1]?.length ?? 0;
    const grouped = raw.includes(',');
    let frame = 0;

    setDisplay(`${prefix}${format(0, decimals, grouped)}${suffix}`);

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - start) / DURATION, 1);
        const eased = 1 - (1 - p) ** 4;
        setDisplay(
          `${prefix}${format(target * eased, decimals, grouped)}${suffix}`,
        );
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return <span ref={ref}>{display}</span>;
}
