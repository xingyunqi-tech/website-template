'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import {
  DEFAULT_LANG,
  type Lang,
  localizeHref,
  splitLang,
} from '@/i18n/config';
import { getMessages } from '@/i18n/messages';
import styles from '../../status-page.module.scss';

interface Props {
  kind: 'notFound' | 'error';
  /** 仅 error：重试回调 */
  reset?: () => void;
}

// not-found / error 拿不到路由参数，语言从浏览器地址判断
export function StatusContent(props: Props) {
  return (
    <Suspense fallback={<StatusView {...props} lang={DEFAULT_LANG} />}>
      <StatusWithLang {...props} />
    </Suspense>
  );
}

function StatusWithLang(props: Props) {
  const pathname = usePathname();
  return <StatusView {...props} lang={splitLang(pathname).lang} />;
}

function StatusView({ kind, reset, lang }: Props & { lang: Lang }) {
  const t = getMessages(lang).status;
  const home = (
    <Link
      className={kind === 'error' ? styles.secondary : styles.primary}
      href={localizeHref('/', lang)}
    >
      {t.home}
    </Link>
  );
  return (
    <section className={styles.page}>
      <div>
        <p className={styles.code}>{kind === 'error' ? t.errorCode : '404'}</p>
        <h1 className={styles.title}>
          {kind === 'error' ? t.errorTitle : t.notFoundTitle}
        </h1>
        <p className={styles.text}>
          {kind === 'error' ? t.errorText : t.notFoundText}
        </p>
        <div className={styles.actions}>
          {kind === 'error' ? (
            <>
              <button className={styles.primary} onClick={reset} type="button">
                {t.retry}
              </button>
              {home}
            </>
          ) : (
            <>
              {home}
              <Link
                className={styles.secondary}
                href={localizeHref('/posts', lang)}
              >
                {t.browse}
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
