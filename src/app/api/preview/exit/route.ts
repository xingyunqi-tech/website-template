import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSafeCallbackUrl } from '@/lib/safe-callback-url';

export async function GET(request: Request) {
  (await draftMode()).disable();
  const target = new URL(request.url).searchParams.get('redirect') ?? '/';
  redirect(isSafeCallbackUrl(target) ? target : '/');
}
