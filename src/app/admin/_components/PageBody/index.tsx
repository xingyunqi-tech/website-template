import type { ReactNode } from 'react';
import styles from './index.module.scss';

/** 后台页面的内容区：统一的留白与最大宽度 */
export function PageBody({ children }: { children: ReactNode }) {
  return <div className={styles.body}>{children}</div>;
}

/** 列表上方的一行：左边放搜索与筛选，右边放主要操作 */
export function Toolbar({
  children,
  actions,
}: {
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.filters}>{children}</div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}
