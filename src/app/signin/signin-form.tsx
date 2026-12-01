'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { isOtpInvalidated, resolveAuthError } from '@/lib/auth-error';
import type { AuthMethod } from '@/lib/auth-methods';
import { isSafeCallbackUrl } from '@/lib/safe-callback-url';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_LENGTH = 6;

const inputClass =
  'box-border h-12 w-full rounded-xl border border-solid border-gray-200 bg-gray-50 px-4 text-[0.9375rem] text-gray-900 transition-colors placeholder:text-gray-400 focus:border-[var(--signin-primary)] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[color-mix(in_srgb,var(--signin-primary)_15%,transparent)]';

const labelClass = 'mb-2 block text-sm font-medium text-gray-700';

const submitClass =
  'box-border h-12 w-full cursor-pointer rounded-xl border-0 bg-[var(--signin-primary)] px-4 text-[0.9375rem] font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60';

const errorClass =
  'mb-5 rounded-xl bg-red-50 px-4 py-3 text-center text-sm text-red-600';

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
        className="sr-only"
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
      <div className="flex justify-between gap-2" onPaste={handlePaste}>
        {digits.map((digit, i) => (
          <input
            aria-label={`验证码第 ${i + 1} 位`}
            className="box-border h-12 w-12 flex-1 rounded-xl border border-solid border-gray-200 bg-gray-50 text-center text-lg font-semibold text-gray-900 transition-colors focus:border-[var(--signin-primary)] focus:bg-white focus:ring-4 focus:ring-[color-mix(in_srgb,var(--signin-primary)_15%,transparent)] focus:outline-none"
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
      {error && <div className={errorClass}>{error}</div>}
      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <div>
          <label className={labelClass} htmlFor="ep-email">
            邮箱
          </label>
          <input
            autoComplete="email"
            className={inputClass}
            id="ep-email"
            onChange={(e) => setEmail(e.target.value)}
            placeholder="请输入邮箱"
            required
            type="email"
            value={email}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="ep-password">
            密码
          </label>
          <input
            autoComplete="current-password"
            className={inputClass}
            id="ep-password"
            onChange={(e) => setPassword(e.target.value)}
            placeholder="请输入密码"
            required
            type="password"
            value={password}
          />
        </div>
        <button className={submitClass} disabled={loading} type="submit">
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
      {error && <div className={errorClass}>{error}</div>}
      {step === 'input' ? (
        <form className="flex flex-col gap-5" onSubmit={handleSend}>
          <div>
            <label className={labelClass} htmlFor="eo-email">
              邮箱
            </label>
            <input
              autoComplete="email"
              className={inputClass}
              id="eo-email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="请输入邮箱"
              required
              type="email"
              value={email}
            />
          </div>
          <button className={submitClass} disabled={loading} type="submit">
            {loading ? '发送中...' : '获取验证码'}
          </button>
        </form>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={handleVerify}
          ref={formRef}
        >
          <p className="mb-2 text-center text-sm text-gray-500">
            验证码已发送至 {email}
          </p>
          <div>
            <label className={labelClass} htmlFor="eo-otp-hidden">
              验证码
            </label>
            <OtpBoxes digits={digits} idPrefix="eo" onChange={updateDigits} />
          </div>
          <button className={submitClass} disabled={loading} type="submit">
            {loading ? '验证中...' : '验证'}
          </button>
          <button
            className="w-full cursor-pointer border-0 bg-transparent text-center text-sm text-gray-500 hover:text-[var(--signin-primary)] disabled:cursor-not-allowed disabled:opacity-40"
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

interface SignInFormProps {
  authMethod: AuthMethod;
  siteName: string;
  primaryColor: string;
}

function SignInFormInner({
  authMethod,
  siteName,
  primaryColor,
}: SignInFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const raw = searchParams.get('callbackUrl') ?? '/';
  const callbackUrl = isSafeCallbackUrl(raw) ? raw : '/';

  const handleSuccess = () => {
    router.push(callbackUrl);
    router.refresh();
  };

  return (
    <div
      className="grid min-h-screen grid-cols-[minmax(0,5fr)_minmax(0,6fr)] bg-white"
      style={{ '--signin-primary': primaryColor } as React.CSSProperties}
    >
      <aside
        className="relative flex flex-col justify-between overflow-hidden p-12 text-white"
        style={{
          background: `radial-gradient(circle at 85% 15%, color-mix(in srgb, ${primaryColor} 55%, transparent), transparent 60%), radial-gradient(circle at 0% 100%, rgb(80 90 255 / 0.22), transparent 55%), #0a0a0c`,
        }}
      >
        <Link
          className="text-xl font-semibold text-white no-underline hover:opacity-80"
          href="/"
        >
          {siteName}
        </Link>
        <div>
          <p className="m-0 text-sm font-semibold tracking-[0.2em] text-[var(--signin-primary)] uppercase">
            Admin Console
          </p>
          <h2 className="m-0 mt-5 text-4xl leading-tight font-semibold">
            管理内容、线索与门户配置
          </h2>
          <p className="m-0 mt-4 max-w-md text-base leading-relaxed text-white/65">
            发布文章、跟进用户咨询、调整首页区块，所有改动保存后即时生效。
          </p>
        </div>
        <p className="m-0 text-sm text-white/40">© {siteName}</p>
      </aside>

      <main className="flex items-center justify-center px-8 py-12">
        <div className="w-full max-w-[25rem]">
          <h1 className="m-0 text-3xl font-semibold text-gray-900">登录</h1>
          <p className="m-0 mt-2 mb-8 text-sm text-gray-500">
            {subtitleMap[authMethod]}
          </p>
          {authMethod === 'email-password' && (
            <EmailPasswordForm onSuccess={handleSuccess} />
          )}
          {authMethod === 'email-otp' && (
            <EmailOtpForm onSuccess={handleSuccess} />
          )}
          <Link
            className="mt-8 inline-flex text-sm text-gray-500 no-underline hover:text-[var(--signin-primary)]"
            href="/"
          >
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
