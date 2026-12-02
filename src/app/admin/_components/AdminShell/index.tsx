'use client';

import {
  DownOutlined,
  FileOutlined,
  FileTextOutlined,
  FormOutlined,
  GlobalOutlined,
  HistoryOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import {
  App,
  Avatar,
  Button,
  Dropdown,
  Layout,
  Menu,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useFrontendConfig } from '@/hooks/use-frontend-config';
import { authClient } from '@/lib/auth-client';
import { pickI18nText } from '@/lib/i18n-text';
import styles from './index.module.scss';

const SITE_NAME_FALLBACK = 'Website';

const { Sider, Content, Header } = Layout;

const MENU_ITEMS: MenuProps['items'] = [
  { key: '/admin/posts', icon: <FileTextOutlined />, label: '文章' },
  { key: '/admin/post-categories', icon: <TagsOutlined />, label: '文章分类' },
  { key: '/admin/pages', icon: <FileOutlined />, label: '页面' },
  { key: '/admin/leads', icon: <FormOutlined />, label: '用户咨询' },
  { type: 'divider' },
  {
    key: '/admin/audit-logs',
    icon: <HistoryOutlined />,
    label: '审计日志',
  },
  {
    key: '/admin/setting',
    icon: <SettingOutlined />,
    label: '门户设置',
  },
];

const PAGE_TITLES: Record<string, string> = {
  '/admin/posts': '文章',
  '/admin/post-categories': '文章分类',
  '/admin/pages': '页面',
  '/admin/leads': '用户咨询',
  '/admin/audit-logs': '审计日志',
  '/admin/setting': '门户设置',
};

function getPageTitle(pathname: string): string {
  const match = Object.keys(PAGE_TITLES).find(
    (key) => pathname === key || pathname.startsWith(`${key}/`),
  );
  return match ? (PAGE_TITLES[match] ?? '') : '';
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { modal } = App.useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const { data: session } = authClient.useSession();
  const frontendConfig = useFrontendConfig();
  const siteName = pickI18nText(
    frontendConfig.basic?.systemTitle,
    'zh-CN',
    SITE_NAME_FALLBACK,
  );
  const {
    token: { colorBgContainer, colorPrimary, colorBorderSecondary },
  } = theme.useToken();
  const pageTitle = getPageTitle(pathname);
  const userLabel = session?.user?.email ?? session?.user?.name ?? '';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsed={collapsed}
        style={{
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          borderRight: '1px solid #f0f0f0',
        }}
        theme="light"
        trigger={null}
        width={220}
      >
        <div
          style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
        >
          {/* Logo */}
          <div
            style={{
              height: 64,
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'space-between',
              padding: collapsed ? '0' : '0 16px',
              borderBottom: '1px solid #f0f0f0',
            }}
          >
            {!collapsed && (
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  minWidth: 0,
                }}
              >
                <span
                  aria-hidden
                  style={{
                    display: 'inline-flex',
                    flexShrink: 0,
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: colorPrimary,
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {siteName.slice(0, 1).toUpperCase()}
                </span>
                <span
                  style={{
                    overflow: 'hidden',
                    fontWeight: 600,
                    fontSize: 16,
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {siteName}
                </span>
              </span>
            )}
            <Button
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              type="text"
            />
          </div>

          {/* 菜单 */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <Menu
              items={MENU_ITEMS}
              mode="inline"
              onClick={({ key }) => router.push(key)}
              selectedKeys={[pathname]}
              style={{ borderRight: 0 }}
            />
          </div>

          {/* 底部：返回前台 */}
          <div
            style={{
              flexShrink: 0,
              padding: collapsed ? '12px 0' : '12px 16px',
              borderTop: '1px solid #f0f0f0',
              display: 'flex',
              justifyContent: collapsed ? 'center' : 'flex-start',
            }}
          >
            {collapsed ? (
              <Tooltip placement="right" title="返回前台">
                <Link
                  aria-label="返回前台"
                  href="/"
                  style={{ color: '#8c8c8c', fontSize: 16 }}
                  target="_blank"
                >
                  <GlobalOutlined />
                </Link>
              </Tooltip>
            ) : (
              <Link className={styles.frontLink} href="/" target="_blank">
                <GlobalOutlined />
                返回前台
              </Link>
            )}
          </div>
        </div>
      </Sider>

      <Layout
        style={{
          marginLeft: collapsed ? 80 : 220,
          transition: 'margin-left 0.2s',
        }}
      >
        <Header
          style={{
            background: colorBgContainer,
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${colorBorderSecondary}`,
            height: 64,
          }}
        >
          <Typography.Text strong style={{ fontSize: 16 }}>
            {pageTitle}
          </Typography.Text>
          {session?.user && (
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'logout',
                    icon: <LogoutOutlined />,
                    label: '退出登录',
                    onClick: () => {
                      modal.confirm({
                        title: '确认退出',
                        content: '确定要退出登录吗？',
                        okText: '确定退出',
                        cancelText: '取消',
                        onOk: () =>
                          authClient.signOut().then(() => {
                            router.push('/signin');
                          }),
                      });
                    },
                  },
                ],
              }}
              trigger={['hover']}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#555',
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <Avatar size={28} style={{ background: colorPrimary }}>
                  {userLabel.slice(0, 1).toUpperCase()}
                </Avatar>
                {userLabel}
                <DownOutlined style={{ fontSize: 10, color: '#999' }} />
              </span>
            </Dropdown>
          )}
        </Header>
        <Content>{children}</Content>
      </Layout>
    </Layout>
  );
}
