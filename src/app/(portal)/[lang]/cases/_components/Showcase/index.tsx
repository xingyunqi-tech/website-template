'use client';

import Link from 'next/link';
import { type CSSProperties, useEffect, useRef } from 'react';
import styles from './index.module.scss';

export interface ShowcaseItem {
  id: number;
  href: string;
  title: string;
  /** 品类、路线等短标签 */
  tags: string[];
  text: string;
  date: string;
  cover: string | null;
}

/** 每个案例占用的竖向滚动距离（vh） */
const STEP_VH = 90;
const PINNED_QUERY =
  '(min-width: 761px) and (prefers-reduced-motion: no-preference)';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * 案例陈列：画面钉住，中间一个固定画框；滚动时案例卡片依次滑进画框，
 * 两侧的卡片缩小变暗，只有画框里的那张显示文字说明。
 * 窄屏或开启「减少动态效果」时退化为普通的竖向列表。
 */
export function Showcase({
  items,
  offset,
  total,
  viewLabel,
}: {
  items: ShowcaseItem[];
  /** 本页第一个案例之前的案例数，用于编号 */
  offset: number;
  /** 全部案例数 */
  total: number;
  viewLabel: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const strip = stripRef.current;
    if (!root || !strip) return;
    const pinned = window.matchMedia(PINNED_QUERY);
    const cards = Array.from(strip.children) as HTMLElement[];
    let frame = 0;

    const apply = () => {
      if (!pinned.matches) {
        strip.style.transform = '';
        for (const card of cards) {
          card.style.transform = '';
          card.style.opacity = '';
          card.style.removeProperty('--caption');
          card.inert = false;
        }
        return;
      }
      const rect = root.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const progress =
        span > 0 ? Math.min(Math.max(-rect.top / span, 0), 1) : 0;
      const focus = progress * (cards.length - 1);
      const first = cards[0];
      const second = cards[1];
      // 相邻两张卡片的间距（含空隙）
      const pitch = first && second ? second.offsetLeft - first.offsetLeft : 0;
      strip.style.transform = `translate3d(${(-focus * pitch).toFixed(1)}px, 0, 0)`;
      cards.forEach((card, i) => {
        const distance = Math.abs(i - focus);
        const near = Math.min(distance, 1);
        card.style.transform = `scale(${(1 - near * 0.22).toFixed(3)})`;
        card.style.opacity = (1 - Math.min(distance, 1.5) * 0.5).toFixed(3);
        // 文字说明只给画框里的那张
        card.style.setProperty(
          '--caption',
          Math.max(0, 1 - distance * 2.4).toFixed(3),
        );
        card.inert = distance > 0.5;
      });
      if (counterRef.current) {
        counterRef.current.textContent = pad(offset + Math.round(focus) + 1);
      }
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    pinned.addEventListener('change', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      pinned.removeEventListener('change', update);
    };
  }, [offset]);

  return (
    <section
      className={styles.show}
      ref={rootRef}
      style={
        {
          '--show-height': `${100 + (items.length - 1) * STEP_VH}vh`,
        } as CSSProperties
      }
    >
      <div className={styles.pin}>
        <div aria-hidden className={styles.frame}>
          <span className={`${styles.corner} ${styles.tl}`} />
          <span className={`${styles.corner} ${styles.tr}`} />
          <span className={`${styles.corner} ${styles.bl}`} />
          <span className={`${styles.corner} ${styles.br}`} />
        </div>
        <div className={styles.strip} ref={stripRef}>
          {items.map((item, idx) => (
            <article className={styles.card} key={item.id}>
              <Link className={styles.cover} href={item.href}>
                {item.cover ? (
                  <img alt={item.title} src={item.cover} />
                ) : (
                  // 没有配图时用箱唛样式的封面：大编号、标签和条码
                  <span aria-hidden className={styles.mark}>
                    <span className={styles.markNo}>
                      {pad(offset + idx + 1)}
                    </span>
                    <span className={styles.markTags}>
                      {item.tags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </span>
                    <span className={styles.barcode} />
                  </span>
                )}
              </Link>
              <div className={styles.caption}>
                <p className={styles.meta}>
                  <time>{item.date}</time>
                  {item.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </p>
                <h2 className={styles.title}>
                  <Link href={item.href}>{item.title}</Link>
                </h2>
                {item.text && <p className={styles.text}>{item.text}</p>}
                <Link className={styles.more} href={item.href}>
                  {viewLabel} <span aria-hidden>→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
        <p aria-hidden className={styles.counter}>
          <span ref={counterRef}>{pad(offset + 1)}</span> / {pad(total)}
        </p>
      </div>
    </section>
  );
}
