import type { CSSProperties } from 'react';
// reset 仅在 portal 子树生效，避免影响 admin 子树的 AntD 组件默认样式
import '@/styles/reset.css';
import { PortalFooter } from '@/components/PortalFooter';
import { PortalHeader } from '@/components/PortalHeader';
import { DEFAULT_PORTAL_LOGO } from '@/constants/portal';
import { PortalLayoutProvider } from '@/context/portal-layout-context';
import { getFrontendConfig, getPortalTitle } from '@/server/services/config';

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cfg, siteName] = await Promise.all([
    getFrontendConfig(),
    getPortalTitle('en-US'),
  ]);
  const primaryColor = cfg.basic?.primaryColor || '#ff6b3d';

  return (
    <PortalLayoutProvider>
      <div
        className="portal-root"
        style={
          {
            '--portal-primary': primaryColor,
            '--ant-color-primary': primaryColor,
          } as CSSProperties
        }
      >
        <PortalHeader
          ctaHref={cfg.nav?.ctaHref}
          ctaText={cfg.nav?.ctaText}
          links={(cfg.nav?.links ?? []).filter((l) => l.label && l.href)}
          logo={cfg.basic?.logoImage || DEFAULT_PORTAL_LOGO}
          siteName={siteName}
          transparentOnHome={cfg.home?.hero?.enabled ?? false}
        />
        <main>{children}</main>
        <PortalFooter />
      </div>
    </PortalLayoutProvider>
  );
}
