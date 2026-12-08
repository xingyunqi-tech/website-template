'use client';

import { useEffect, useState } from 'react';
import { LogoMark } from '@/components/LogoMark';
import styles from './index.module.scss';

const INTRO_ID = 'portal-intro';

/** 本次页面生命周期里开场层是否已经挂载过 */
let played = false;

/**
 * 本次会话里第一次打开站点时播放开场；之后的整页加载直接把开场层藏掉。
 * 必须是紧跟在开场层后面的内联脚本：要赶在它绘制之前执行。
 * 脚本改的是开场层自己的 style，该元素标了 suppressHydrationWarning，不会触发水合告警。
 */
const HIDE_IF_SEEN = `try{if(sessionStorage.getItem('portal-intro'))document.getElementById('${INTRO_ID}').style.display='none';else sessionStorage.setItem('portal-intro','1')}catch(e){}`;

/**
 * 开场：品牌标志、读数与进度线，随后整层上移揭开页面。
 * 全程由 CSS 动画驱动，不依赖脚本加载完成；时长固定，读数不代表真实的加载进度。
 */
export function Preloader({ name }: { name: string }) {
  // 只有整页加载时才渲染开场层。站内切换语言会重新挂载布局，那时不该重播
  const [first] = useState(() => !played);
  useEffect(() => {
    played = true;
  }, []);
  if (!first) return null;

  return (
    <>
      <div
        aria-hidden
        className={styles.intro}
        id={INTRO_ID}
        suppressHydrationWarning
      >
        <LogoMark className={styles.mark} size={84} />
        <p className={styles.name}>{name}</p>
        <div className={styles.meter}>
          <span className={styles.line} />
          <span className={styles.count} />
        </div>
      </div>
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定的内联脚本，不含任何外部输入
        dangerouslySetInnerHTML={{ __html: HIDE_IF_SEEN }}
      />
    </>
  );
}
