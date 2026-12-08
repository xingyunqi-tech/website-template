import Link from 'next/link';
import { Chapter } from '../Chapter';
import shared from '../shared.module.scss';
import type { StoryConfig } from '../types';
import styles from './index.module.scss';

/** 首屏之后的四幕：侧面、开箱、堆叠、图纸，与 3D 场景的第 1–4 幕一一对应 */
export function HomeStory({ box, open, stack, process }: StoryConfig) {
  const steps = (process?.steps ?? []).filter((s) => s.title || s.label);

  return (
    <>
      <Chapter className={styles.split} index={1}>
        <div className={styles.lead}>
          {box?.kicker && <p className={shared.kicker}>{box.kicker}</p>}
          {box?.title && <h2 className={styles.title}>{box.title}</h2>}
        </div>
        {box?.text && <p className={styles.aside}>{box.text}</p>}
      </Chapter>

      <Chapter className={styles.centered} index={2}>
        <div>
          {open?.kicker && <p className={shared.kicker}>{open.kicker}</p>}
          {open?.title && <h2 className={styles.title}>{open.title}</h2>}
        </div>
        <div className={styles.foot}>
          {open?.text && <p className={styles.text}>{open.text}</p>}
          {open?.linkText && open.linkHref && (
            <Link className={shared.btnPrimary} href={open.linkHref}>
              {open.linkText}
              <span aria-hidden>→</span>
            </Link>
          )}
        </div>
      </Chapter>

      <Chapter className={styles.left} index={3}>
        {stack?.kicker && <p className={shared.kicker}>{stack.kicker}</p>}
        {stack?.title && <h2 className={styles.title}>{stack.title}</h2>}
        {stack?.text && <p className={styles.text}>{stack.text}</p>}
        {stack?.linkText && stack.linkHref && (
          <Link className={shared.btnGhost} href={stack.linkHref}>
            {stack.linkText}
            <span aria-hidden>→</span>
          </Link>
        )}
      </Chapter>

      <Chapter className={styles.spread} fadeOut={false} index={4}>
        <div>
          {process?.kicker && <p className={shared.kicker}>{process.kicker}</p>}
          {process?.title && <h2 className={styles.title}>{process.title}</h2>}
        </div>
        <div className={styles.foot}>
          {steps.length > 0 && (
            <ol className={styles.steps}>
              {steps.map((step, idx) => (
                <li className={styles.step} key={`${step.title}-${idx}`}>
                  <span className={styles.stepNo}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {step.title && <span>{step.title}</span>}
                  {step.label && (
                    <span className={styles.stepLabel}>{step.label}</span>
                  )}
                </li>
              ))}
            </ol>
          )}
          {process?.linkText && process.linkHref && (
            <Link className={shared.btnPrimary} href={process.linkHref}>
              {process.linkText}
              <span aria-hidden>→</span>
            </Link>
          )}
        </div>
      </Chapter>
    </>
  );
}
