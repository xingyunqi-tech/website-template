'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import styles from './index.module.scss';

/** 进入视口时为子元素（带 data-reveal）依次触发淡入上移 */
export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`${styles.reveal} ${visible ? styles.visible : ''}`}
      ref={ref}
    >
      {children}
    </div>
  );
}
