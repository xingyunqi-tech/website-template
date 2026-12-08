'use client';

import {
  DashboardOutlined,
  DownOutlined,
  ExportOutlined,
  FileOutlined,
  FileTextOutlined,
  FormOutlined,
  HistoryOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  StarOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import {
  App,
  Avatar,
  Button,
  ConfigProvider,
  Dropdown,
  Layout,
  Menu,
  theme,
} from 'antd';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { LogoMark } from '@/components/LogoMark';
import { useFrontendConfig } from '@/hooks/use-frontend-config';
import { authClient } from '@/lib/auth-client';
import { pickI18nText } from '@/lib/i18n-text';
import styles from './index.module.scss';

const SITE_NAME_FALLBACK = 'Website';
const SIDER_WIDTH = 224;
const SIDER_COLLAPSED = 72;
const SIDER_BG = '#0a1220';

const { Sider, Content, Header } = Layout;

/** 侧栏菜单。key 即跳转地址；案例是文章页的一个视图，用查询参数区分 */
const CASES_KEY = '/admin/posts?view=cases';
const MENU: { key: string; label: string; icon: React.ReactNode }[][] = [
  [{ key: '/admin', label: '概览', icon: <DashboardOutlined /> }],
  [
    { key: '/admin/leads', label: '用户咨询', icon: <FormOutlined /> },
    { key: '/admin/posts', label: '文章', icon: <FileTextOutlined /> },
    { key: CASES_KEY, label: '案例', icon: <StarOutlined /> },
    {
      key: '/admin/post-categories',
      label: '文章分类',
      icon: <TagsOutlined />,
    },
    { key: '/admin/pages', label: '页面', icon: <FileOutlined /> },
  ],
  [
    { key: '/admin/setting', label: '门户设置', icon: <SettingOutlined /> },
    { key: '/admin/audit-logs', label: '审计日志', icon: <HistoryOutlined /> },
  ],
];
const GROUP_TITLES = [undefined, '内容', '系统'];

type MenuItems = NonNullable<MenuProps['items']>;

const MENU_ITEMS: MenuItems = MENU.flatMap((group, i): MenuItems => {
  const title = GROUP_TITLES[i];
  const children = group.map(({ key, label, icon }) => ({ key, label, icon }));
  return title
    ? [{ type: 'group' as const, key: title, label: title, children }]
    : children;
});

const TITLES = Object.fromEntries(
  MENU.flat().map(({ key, label }) => [key, label]),
);

/** 当前地址对应的菜单项 */
function activeKey(pathname: string, view: string | null) {
  if (pathname === '/admin/posts' && view === 'cases') return CASES_KEY;
  const keys = MENU.flat()
    .map((item) => item.key)
    .filter((key) => !key.includes('?'));
  // 取最长的匹配，避免 /admin 把所有子页面都算作自己
  return (
    keys
      .filter((key) => pathname === key || pathname.startsWith(`${key}/`))
      .sort((a, b) => b.length - a.length)[0] ?? ''
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  // useSearchParams 在预渲染时需要 Suspense 边界
  return (
    <Suspense>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { modal } = App.useApp();
  const pathname = usePathname();
  const view = useSearchParams().get('view');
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
  const current = activeKey(pathname, view);
  const userLabel = session?.user?.email ?? session?.user?.name ?? '';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        className={styles.sider}
        collapsed={collapsed}
        collapsedWidth={SIDER_COLLAPSED}
        // 侧栏用门户同一套深海蓝
        style={{ position: 'fixed', background: SIDER_BG }}
        trigger={null}
        width={SIDER_WIDTH}
      >
        <div className={styles.siderInner}>
          <Link className={styles.brand} href="/admin">
            <LogoMark size={30} />
            {!collapsed && <span className={styles.brandName}>{siteName}</span>}
          </Link>

          {/* 菜单的配色只在这里覆盖，不影响内容区的浅色主题 */}
          <ConfigProvider
            theme={{
              components: {
                Menu: {
                  darkItemBg: 'transparent',
                  darkSubMenuItemBg: 'transparent',
                  darkItemColor: 'rgb(238 243 250 / 0.72)',
                  darkItemHoverBg: 'rgb(238 243 250 / 0.08)',
                  darkItemSelectedBg: colorPrimary,
                  darkItemSelectedColor: '#fff',
                  darkGroupTitleColor: 'rgb(238 243 250 / 0.4)',
                  itemBorderRadius: 8,
                  itemHeight: 42,
                },
              },
            }}
          >
            <Menu
              className={styles.menu}
              inlineCollapsed={collapsed}
              items={MENU_ITEMS}
              mode="inline"
              onClick={({ key }) => router.push(key)}
              selectedKeys={[current]}
              style={{ background: 'transparent', borderInlineEnd: 0 }}
              theme="dark"
            />
          </ConfigProvider>

          <button
            aria-label={collapsed ? '展开侧栏' : '收起侧栏'}
            className={styles.collapse}
            onClick={() => setCollapsed(!collapsed)}
            type="button"
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            {!collapsed && <span>收起</span>}
          </button>
        </div>
      </Sider>

      <Layout
        style={{
          marginLeft: collapsed ? SIDER_COLLAPSED : SIDER_WIDTH,
          transition: 'margin-left 0.2s',
        }}
      >
        <Header
          className={styles.header}
          style={{
            background: colorBgContainer,
            borderBottom: `1px solid ${colorBorderSecondary}`,
          }}
        >
          <h1 className={styles.title}>{TITLES[current] ?? ''}</h1>
          <div className={styles.headerActions}>
            <Button
              href="/"
              icon={<ExportOutlined />}
              target="_blank"
              type="text"
            >
              查看前台
            </Button>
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
                trigger={['click']}
              >
                <button className={styles.user} type="button">
                  <Avatar size={28} style={{ background: colorPrimary }}>
                    {userLabel.slice(0, 1).toUpperCase()}
                  </Avatar>
                  <span className={styles.userName}>{userLabel}</span>
                  <DownOutlined style={{ fontSize: 10, opacity: 0.5 }} />
                </button>
              </Dropdown>
            )}
          </div>
        </Header>
        <Content>{children}</Content>
      </Layout>
    </Layout>
  );
}
