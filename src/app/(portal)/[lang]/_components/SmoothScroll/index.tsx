'use client';

import { useEffect } from 'react';

/** 每帧向目标位置靠近的比例：越小越「滑」，也越跟不上手 */
const EASE = 0.12;
/** deltaMode 为「行」时，一行折算的像素 */
const LINE_HEIGHT = 40;

/** 事件目标是否在一个自己还能滚的容器里（下拉框、文本域、弹层等），是的话不接管 */
function insideScrollable(target: EventTarget | null, deltaY: number) {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const { overflowY } = getComputedStyle(el);
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight
    ) {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * 带惯性的滚轮滚动：滚轮只改变目标位置，页面每帧向目标缓动过去，
 * 滚动驱动的 3D 画面和横向长卷因此连贯地跟手。
 * 只接管鼠标滚轮；触屏、键盘、拖滚动条仍是浏览器原生行为，
 * 开启「减少动态效果」时完全不启用。
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let target = window.scrollY;
    let current = target;
    let frame = 0;
    let running = false;

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };
    const step = () => {
      current += (target - current) * EASE;
      if (Math.abs(target - current) < 0.5) {
        current = target;
        running = false;
      }
      window.scrollTo({ top: current, behavior: 'instant' });
      if (running) frame = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      // 缩放手势、横向滚动、已被别处处理的事件都不接管
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (insideScrollable(e.target, e.deltaY)) return;
      if (getComputedStyle(document.documentElement).overflowY === 'hidden')
        return;
      e.preventDefault();
      const unit =
        e.deltaMode === 1
          ? LINE_HEIGHT
          : e.deltaMode === 2
            ? window.innerHeight
            : 1;
      if (!running) {
        current = window.scrollY;
        target = current;
      }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      target = Math.min(Math.max(target + e.deltaY * unit, 0), max);
      if (!running) {
        running = true;
        frame = requestAnimationFrame(step);
      }
    };

    // 缓动途中页面被别的方式滚走（换页回顶、锚点、键盘、拖滚动条）：让位
    const onScroll = () => {
      if (running && Math.abs(window.scrollY - current) > 4) stop();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return null;
}
