'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import {
  DEFAULT_LANG,
  type Lang,
  languageOf,
  localizeHref,
  splitLang,
} from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import styles from '../root-status.module.scss';

// 根级 404 拿不到路由参数，语言从浏览器地址判断
export function RootNotFound() {
  return (
    <Suspense fallback={<View lang={DEFAULT_LANG} />}>
      <WithLang />
    </Suspense>
  );
}

function WithLang() {
  return <View lang={splitLang(usePathname()).lang} />;
}

function View({ lang }: { lang: Lang }) {
  const t = getMessages(lang).status;
  return (
    <main className={styles.page} lang={languageOf(lang).htmlLang}>
      <div className={styles.content}>
        <h1 className={styles.title}>404</h1>
        <p className={styles.text}>{t.notFoundTitle}</p>
        <Link className={styles.action} href={localizeHref('/', lang)}>
          {t.home}
        </Link>
      </div>
    </main>
  );
}
