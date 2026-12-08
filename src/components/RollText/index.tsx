import type { CSSProperties } from 'react';
import styles from './index.module.scss';

/**
 * 悬停时逐字向上翻滚的文字。放在链接或按钮里使用：外层 a / button 悬停或聚焦时触发。
 * 读屏只读到一遍完整文字。
 */
export function RollText({ text }: { text: string }) {
  return (
    <span className={styles.roll}>
      <span className={styles.plain}>{text}</span>
      <span aria-hidden className={styles.letters}>
        {Array.from(text).map((char, i) => {
          const glyph = char === ' ' ? ' ' : char;
          return (
            <span
              className={styles.letter}
              data-char={glyph}
              key={`${char}-${i}`}
              style={{ '--i': i } as CSSProperties}
            >
              {glyph}
            </span>
          );
        })}
      </span>
    </span>
  );
}
