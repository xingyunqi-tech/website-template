import type { Config } from 'drizzle-kit';

import { env } from '@/env';

export default {
  schema: ['./src/server/db/schema.ts'],
  dialect: 'postgresql',
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  // better-auth 的表不带 app_ 前缀，需显式列出
  tablesFilter: ['app_*', 'user', 'session', 'account', 'verification'],
} satisfies Config;
