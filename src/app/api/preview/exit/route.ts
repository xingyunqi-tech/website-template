import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { isSafeCallbackUrl } from '@/lib/safe-callback-url';

export async function GET(request: Request) {
  (await draftMode()).disable();
  const url = new URL(request.url);
  const target = url.searchParams.get('redirect') ?? '/';
  return NextResponse.redirect(
    new URL(isSafeCallbackUrl(target) ? target : '/', url),
  );
}
