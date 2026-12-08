import Link from 'next/link';
import { SvgIcon } from '@/components/SvgIcon';
import styles from './index.module.scss';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  /** 列表页路径，页码通过 ?page=n 传递，第 1 页不带参数 */
  basePath: string;
  className?: string;
  /** 界面文案，默认英文 */
  labels?: { label: string; previous: string; next: string };
}

const DEFAULT_LABELS = {
  label: 'Pagination',
  previous: 'Previous Page',
  next: 'Next Page',
};

type PageSlot = number | 'gap';

export function getPageSlots(current: number, total: number): PageSlot[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);
  const slots: PageSlot[] = [];
  for (const p of sorted) {
    const last = slots[slots.length - 1];
    if (typeof last === 'number' && p - last > 1) {
      slots.push(p - last === 2 ? last + 1 : 'gap');
    }
    slots.push(p);
  }
  return slots;
}

export function Pagination({
  currentPage,
  totalPages,
  basePath,
  className,
  labels = DEFAULT_LABELS,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const sep = basePath.includes('?') ? '&' : '?';
  const href = (p: number) =>
    p <= 1 ? basePath : `${basePath}${sep}page=${p}`;
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  const prevContent = (
    <>
      <SvgIcon
        className={styles.flip}
        height={20}
        name="arrow-thin-right"
        width={20}
      />
      <span>{labels.previous}</span>
    </>
  );
  const nextContent = (
    <>
      <span>{labels.next}</span>
      <SvgIcon height={20} name="arrow-thin-right" width={20} />
    </>
  );

  return (
    <nav
      aria-label={labels.label}
      className={`${styles.pagination} ${className ?? ''}`}
    >
      {canPrev ? (
        <Link className={styles.nav} href={href(currentPage - 1)}>
          {prevContent}
        </Link>
      ) : (
        <span aria-disabled className={`${styles.nav} ${styles.disabled}`}>
          {prevContent}
        </span>
      )}

      <div className={styles.pages}>
        {getPageSlots(currentPage, totalPages).map((slot, idx) =>
          slot === 'gap' ? (
            <span className={styles.gap} key={`gap-${idx}`}>
              …
            </span>
          ) : slot === currentPage ? (
            <span aria-current="page" className={styles.pageActive} key={slot}>
              {slot}
            </span>
          ) : (
            <Link className={styles.page} href={href(slot)} key={slot}>
              {slot}
            </Link>
          ),
        )}
      </div>

      {canNext ? (
        <Link className={styles.nav} href={href(currentPage + 1)}>
          {nextContent}
        </Link>
      ) : (
        <span aria-disabled className={`${styles.nav} ${styles.disabled}`}>
          {nextContent}
        </span>
      )}
    </nav>
  );
}
