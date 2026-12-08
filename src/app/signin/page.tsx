import { connection } from 'next/server';
import { env } from '@/env';
import { parseAuthMethod } from '@/lib/auth-methods';
import {
  getContainerBrand,
  getFrontendConfig,
  getSiteName,
} from '@/server/services/config';
import SignInForm from './_components/SignInForm';

// env.AUTH_METHOD 是运行时变量，按请求读取
export const instant = false;

export default async function SignInPage() {
  await connection();
  const authMethod = parseAuthMethod(env.AUTH_METHOD);
  const [siteName, cfg, brand] = await Promise.all([
    getSiteName(),
    getFrontendConfig(),
    getContainerBrand(),
  ]);
  return (
    <SignInForm
      authMethod={authMethod}
      brand={brand}
      defaultPage={cfg.basic?.defaultPage}
      primaryColor={cfg.basic?.primaryColor || '#ff7a1a'}
      siteName={siteName}
    />
  );
}
