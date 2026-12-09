'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { LogoMark } from '@/components/LogoMark';
import { authClient } from '@/lib/auth-client';
import { isOtpInvalidated, resolveAuthError } from '@/lib/auth-error';
import type { AuthMethod } from '@/lib/auth-methods';
import { isSafeCallbackUrl } from '@/lib/safe-callback-url';
import { SignInScene } from '../SignInScene';
import styles from './index.module.scss';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 6;

function useCountdown() {
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const start = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(60);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const reset = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setCountdown(0);
  };

  return { countdown, start, reset };
}

function OtpBoxes({
  digits,
  onChange,
  idPrefix,
}: {
  digits: string[];
  onChange: (next: string[]) => void;
  idPrefix: string;
}) {
  const boxRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    boxRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < OTP_LENGTH; i++) {
        next[index + i] = cleaned[i] ?? '';
      }
      onChange(next);
      boxRefs.current[
        Math.min(index + cleaned.length, OTP_LENGTH - 1)
      ]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = cleaned;
    onChange(next);
    if (cleaned && index < OTP_LENGTH - 1) {
      boxRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      onChange(next);
      boxRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    const next = [...digits];
    for (let i = 0; i < pasted.length && i < OTP_LENGTH; i++) {
      next[i] = pasted[i] ?? '';
    }
    onChange(next);
    boxRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const hiddenId = `${idPrefix}-otp-hidden`;

  return (
    <>
      <input
        autoComplete="one-time-code"
        className={styles.srOnly}
        id={hiddenId}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '');
          if (!v) return;
          const next = Array(OTP_LENGTH).fill('') as string[];
          for (let i = 0; i < v.length && i < OTP_LENGTH; i++)
            next[i] = v[i] ?? '';
          onChange(next);
          boxRefs.current[Math.min(v.length, OTP_LENGTH - 1)]?.focus();
        }}
        tabIndex={-1}
        type="text"
      />
      <div className={styles.otpBoxes} onPaste={handlePaste}>
        {digits.map((digit, i) => (
          <input
            aria-label={`验证码第 ${i + 1} 位`}
            className={styles.otpBox}
            inputMode="numeric"
            key={i}
            maxLength={1}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            ref={(el) => {
              boxRefs.current[i] = el;
            }}
            type="text"
            value={digit}
          />
        ))}
      </div>
    </>
  );
}

function EmailPasswordForm({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setError('邮箱格式不正确');
      return;
    }
    if (!password) {
      setError('请输入密码');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(resolveAuthError(result.error, '登录失败，请检查邮箱和密码'));
        return;
      }
      onSuccess();
    } catch {
      setError('操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {error && <div className={styles.error}>{error}</div>}
      <form className={styles.form} onSubmit={handleSubmit}>
        <div>
          <label className={styles.label} htmlFor="ep-email">
            邮箱
          </label>
          <input
            autoComplete="email"
            className={styles.input}
            id="ep-email"
            onChange={(e) => setEmail(e.target.value)}
            placeholder="请输入邮箱"
            required
            type="email"
            value={email}
          />
        </div>
        <div>
          <label className={styles.label} htmlFor="ep-password">
            密码
          </label>
          <input
            autoComplete="current-password"
            className={styles.input}
            id="ep-password"
            onChange={(e) => setPassword(e.target.value)}
            placeholder="请输入密码"
            required
            type="password"
            value={password}
          />
        </div>
        <button className={styles.submit} disabled={loading} type="submit">
          {loading ? '登录中...' : '登录'}
        </button>
      </form>
    </>
  );
}

function EmailOtpForm({ onSuccess }: { onSuccess: () => void }) {
  const [step, setStep] = useState<'input' | 'code'>('input');
  const [email, setEmail] = useState('');
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { countdown, start, reset } = useCountdown();
  const formRef = useRef<HTMLFormElement>(null);
  // 防止自动提交（验证码填满即触发 submit）与手动提交并发，导致同一验证码被二次消费而误报错误
  const submittingRef = useRef(false);
  const code = digits.join('');

  const updateDigits = useCallback((next: string[]) => {
    setDigits(next);
    if (next.every((d) => d !== '') && next.length === OTP_LENGTH) {
      setTimeout(() => {
        formRef.current?.dispatchEvent(
          new Event('submit', { cancelable: true, bubbles: true }),
        );
      }, 0);
    }
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) {
      setError('邮箱格式不正确');
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError('');
    setLoading(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'sign-in',
      });
      if (result.error) {
        setError(resolveAuthError(result.error, '发送失败，请稍后重试'));
        return;
      }
      setStep('code');
      start();
    } catch {
      setError('发送失败，请稍后重试');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== OTP_LENGTH) {
      setError('请输入验证码');
      return;
    }
    if (submittingRef.current) return;
    submittingRef.current = true;
    setError('');
    setLoading(true);
    try {
      const result = await authClient.signIn.emailOtp({ email, otp: code });
      if (result.error) {
        setError(resolveAuthError(result.error, '验证码错误，请重试'));
        // 验证码已被服务端作废（错误次数过多/过期/失效）：清空旧码并放开「重新获取」，
        // 否则用户会卡在已失效的旧码上一直提示「不正确」。
        if (isOtpInvalidated(result.error)) {
          setDigits(Array(OTP_LENGTH).fill(''));
          reset();
        }
        return;
      }
      onSuccess();
    } catch {
      setError('验证失败，请稍后重试');
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <>
      {error && <div className={styles.error}>{error}</div>}
      {step === 'input' ? (
        <form className={styles.form} onSubmit={handleSend}>
          <div>
            <label className={styles.label} htmlFor="eo-email">
              邮箱
            </label>
            <input
              autoComplete="email"
              className={styles.input}
              id="eo-email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="请输入邮箱"
              required
              type="email"
              value={email}
            />
          </div>
          <button className={styles.submit} disabled={loading} type="submit">
            {loading ? '发送中...' : '获取验证码'}
          </button>
        </form>
      ) : (
        <form className={styles.form} onSubmit={handleVerify} ref={formRef}>
          <p className={styles.otpHint}>验证码已发送至 {email}</p>
          <div>
            <label className={styles.label} htmlFor="eo-otp-hidden">
              验证码
            </label>
            <OtpBoxes digits={digits} idPrefix="eo" onChange={updateDigits} />
          </div>
          <button className={styles.submit} disabled={loading} type="submit">
            {loading ? '验证中...' : '验证'}
          </button>
          <button
            className={styles.resend}
            disabled={countdown > 0}
            onClick={() => {
              setStep('input');
              setDigits(Array(OTP_LENGTH).fill(''));
              setError('');
              reset();
            }}
            type="button"
          >
            {countdown > 0 ? `${countdown}s 后重发` : '重新发送'}
          </button>
        </form>
      )}
    </>
  );
}

const subtitleMap: Record<string, string> = {
  'email-password': '使用邮箱密码登录',
  'email-otp': '使用邮箱验证码登录',
};

const FALLBACK_REDIRECT = '/admin';

interface SignInFormProps {
  authMethod: AuthMethod;
  /** callbackUrl 缺失或不安全时登录后跳转的站内路径 */
  defaultPage?: string;
  siteName: string;
  primaryColor: string;
  /** 印在背景集装箱侧面的字样 */
  brand: string;
}

function SignInFormInner({
  authMethod,
  defaultPage,
  siteName,
  primaryColor,
  brand,
}: SignInFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fallback =
    defaultPage && isSafeCallbackUrl(defaultPage)
      ? defaultPage
      : FALLBACK_REDIRECT;
  const raw = searchParams.get('callbackUrl') ?? fallback;
  const callbackUrl = isSafeCallbackUrl(raw) ? raw : fallback;

  const [focused, setFocused] = useState(false);

  const handleSuccess = () => {
    router.push(callbackUrl);
    router.refresh();
  };

  return (
    <div
      className={styles.page}
      style={{ '--signin-primary': primaryColor } as React.CSSProperties}
    >
      <SignInScene active={focused} brand={brand} primaryColor={primaryColor} />
      <aside className={styles.aside}>
        <Link className={styles.brand} href="/">
          <LogoMark size={32} />
          {siteName}
        </Link>
        <div className={styles.pitch}>
          <p className={styles.eyebrow}>Admin Console</p>
          <h2 className={styles.headline}>管理内容、线索与门户配置</h2>
          <p className={styles.intro}>
            发布文章、跟进用户咨询、调整首页区块，所有改动保存后即时生效。
          </p>
        </div>
        <p className={styles.copyright}>© {siteName}</p>
      </aside>

      <main
        className={styles.main}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
        onFocus={() => setFocused(true)}
      >
        <div className={styles.panel}>
          <h1 className={styles.title}>登录</h1>
          <p className={styles.subtitle}>{subtitleMap[authMethod]}</p>
          {authMethod === 'email-password' && (
            <EmailPasswordForm onSuccess={handleSuccess} />
          )}
          {authMethod === 'email-otp' && (
            <EmailOtpForm onSuccess={handleSuccess} />
          )}
          <Link className={styles.homeLink} href="/">
            ← 返回网站首页
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function SignInForm(props: SignInFormProps) {
  return (
    <Suspense>
      <SignInFormInner {...props} />
    </Suspense>
  );
}
