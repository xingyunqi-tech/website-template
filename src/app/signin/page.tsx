import { connection } from 'next/server';
import { env } from '@/env';
import { parseAuthMethod } from '@/lib/auth-methods';
import { getFrontendConfig, getSiteName } from '@/server/services/config';
import SignInForm from './_components/SignInForm';

// env.AUTH_METHOD 是运行时变量，按请求读取
export const instant = false;

export default async function SignInPage() {
  await connection();
  const authMethod = parseAuthMethod(env.AUTH_METHOD);
  const [siteName, cfg] = await Promise.all([
    getSiteName(),
    getFrontendConfig(),
  ]);
  return (
    <SignInForm
      authMethod={authMethod}
      defaultPage={cfg.basic?.defaultPage}
      primaryColor={cfg.basic?.primaryColor || '#ff6b3d'}
      siteName={siteName}
    />
  );
}
