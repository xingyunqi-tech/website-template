'use client';

import { App, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useMemo } from 'react';
import { useFrontendConfig } from '@/hooks/use-frontend-config';

export function AdminAntdProvider({ children }: { children: React.ReactNode }) {
  const cfg = useFrontendConfig();
  const theme = useMemo(
    () => ({
      token: {
        borderRadius: 8,
        colorPrimary: cfg.basic?.primaryColor || '#ff7a1a',
        // 链接用深海蓝：橙色只留给主要按钮和选中态，满屏的橙色链接太吵
        colorLink: '#1f4fbf',
        colorBgLayout: '#f3f5f9',
        colorTextBase: '#0a1220',
      },
      components: {
        Table: { headerBg: '#f7f8fb', headerColor: '#5b6b82' },
        Card: { headerFontSize: 15 },
      },
    }),
    [cfg.basic?.primaryColor],
  );

  return (
    <ConfigProvider locale={zhCN} theme={theme}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
