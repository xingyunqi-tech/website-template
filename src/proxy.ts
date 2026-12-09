import { getSessionCookie } from 'better-auth/cookies';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { DEFAULT_LANG, isLang, splitLang } from '@/i18n/config';
import { isMalformedPortalUrl } from '@/lib/portal-params';
import { getClientIp } from '@/server/services/get-client-ip';
import {
  authIpLimiter,
  globalIpLimiter,
  otpSendLimiter,
} from '@/server/services/rate-limiter';

// 不分语言的顶层路由：后台、登录页、非法地址的 404 页与 Next 内部地址
const NON_PORTAL = /^\/(admin|signin|invalid-url|_not-found)(\/|$)/;

// /admin/* 未携带 session cookie 时直接跳转登录；会话有效性与管理员身份由 admin layout 校验
const adminPatterns = [/^\/admin(\/|$)/];

// 有成本的验证码发送端点（邮件），单独严格限流
const OTP_SEND_PATHS = new Set(['/api/auth/email-otp/send-verification-otp']);

function rateLimitResponse(retryAfterMs: number, message: string) {
  // 同时返回 message（better-auth 客户端读取此字段）、code 与 error（上传等接口读取 error），
  // 确保限流提示能被前端正确解析展示，而非回退成误导性的「验证码错误」。
  return NextResponse.json(
    { error: message, message, code: 'RATE_LIMITED' },
    {
      status: 429,
      headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) },
    },
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getClientIp(request);

  // API 全局 IP 限流
  if (pathname.startsWith('/api/')) {
    const globalCheck = await globalIpLimiter.check(ip);
    if (!globalCheck.allowed) {
      return rateLimitResponse(
        globalCheck.retryAfterMs,
        '请求过于频繁，请稍后再试',
      );
    }
  }

  // 验证码发送端点：严格限流（有邮件成本）
  if (OTP_SEND_PATHS.has(pathname)) {
    const sendCheck = await otpSendLimiter.check(ip);
    if (!sendCheck.allowed) {
      return rateLimitResponse(
        sendCheck.retryAfterMs,
        '验证码发送过于频繁，请稍后再试',
      );
    }
  }

  // 登录 / 验证端点：宽松限流（防暴力，但不误伤正常登录）。
  // 不含发送端点；验证另有 better-auth allowedAttempts 兜底，故阈值可宽松。
  if (pathname.startsWith('/api/auth/sign-in')) {
    const authCheck = await authIpLimiter.check(ip);
    if (!authCheck.allowed) {
      return rateLimitResponse(
        authCheck.retryAfterMs,
        '登录尝试过于频繁，请稍后再试',
      );
    }
  }

  // API 路由直接放行
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // 其余都是门户页面，交给语言路由；多级未知路径由 (portal)/[lang]/[...rest] 同步 notFound()
  if (!NON_PORTAL.test(pathname)) {
    return portalResponse(request);
  }

  if (
    adminPatterns.some((p) => p.test(pathname)) &&
    !getSessionCookie(request)
  ) {
    const signinUrl = new URL('/signin', request.url);
    signinUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signinUrl);
  }

  return NextResponse.next();
}

/**
 * 门户页面的语言路由。页面文件都在 (portal)/[lang] 下：
 * - 默认语言（中文）网址不带前缀，内部改写到 /zh/...
 * - 显式带默认语言前缀的地址（/zh/...）重定向到不带前缀的规范地址
 * - 其他语言（/en/...）原样放行
 */
function portalResponse(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split('/')[1];
  const { lang, path } = splitLang(pathname);

  if (first === DEFAULT_LANG) {
    return NextResponse.redirect(new URL(`${path}${search}`, request.url), 308);
  }

  // 页面在 Suspense 内调用 notFound() 只能返回 200，格式非法的地址在此返回 404；
  // 校验时先去掉语言前缀
  const bare = new URL(`${path}${search}`, request.url);
  if (isMalformedPortalUrl(bare)) {
    return NextResponse.rewrite(new URL('/invalid-url', request.url));
  }

  if (isLang(first)) return NextResponse.next();

  return NextResponse.rewrite(
    new URL(
      `/${lang}${pathname === '/' ? '' : pathname}${search}`,
      request.url,
    ),
  );
}

export const config = {
  matcher: [
    '/((?!_next|_vercel|.*\\..*).*)',
    '/api/auth/:path*',
    '/api/trpc/:path*',
    '/api/upload',
  ],
};
