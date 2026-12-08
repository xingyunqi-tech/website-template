import styles from './index.module.scss';

export function PreviewBanner({ path }: { path: string }) {
  return (
    <div className={styles.banner} role="status">
      <span>预览模式：当前显示的内容可能尚未发布</span>
      <a
        className={styles.exit}
        href={`/api/preview/exit?redirect=${encodeURIComponent(path)}`}
      >
        退出预览
      </a>
    </div>
  );
}
