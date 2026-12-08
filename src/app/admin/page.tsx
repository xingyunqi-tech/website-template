'use client';

import {
  ArrowRightOutlined,
  FileOutlined,
  FileTextOutlined,
  FormOutlined,
  PlusOutlined,
  SettingOutlined,
  StarOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Empty, Skeleton, Tag } from 'antd';
import Link from 'next/link';
import {
  LEAD_STATUS_BADGE_COLORS,
  LEAD_STATUS_LABELS,
} from '@/constants/leads';
import dayjs from '@/lib/dayjs';
import { useTRPC } from '@/lib/trpc/react';
import { PageBody } from './_components/PageBody';
import styles from './overview.module.scss';

/** 中文姓名姓在前、不加空格；其他语言名在前 */
function displayName({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
  return /[\u4e00-\u9fff]/.test(firstName + lastName)
    ? `${lastName}${firstName}`
    : `${firstName} ${lastName}`;
}

/** 一张统计卡：大数字、说明和跳转 */
function Stat({
  icon,
  label,
  value,
  hint,
  href,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  hint: string;
  href: string;
  accent?: boolean;
}) {
  return (
    <Link
      className={`${styles.stat} ${accent ? styles.accent : ''}`}
      href={href}
    >
      <span className={styles.statIcon}>{icon}</span>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statHint}>
        {hint}
        <ArrowRightOutlined />
      </span>
    </Link>
  );
}

export default function AdminOverviewPage() {
  const trpc = useTRPC();
  const { data, isLoading } = useQuery(trpc.overview.get.queryOptions());

  if (isLoading || !data) {
    return (
      <PageBody>
        <Skeleton active paragraph={{ rows: 8 }} />
      </PageBody>
    );
  }

  const pending = data.leads.new ?? 0;
  const following = data.leads.following ?? 0;
  const peak = Math.max(1, ...data.trend.map((d) => d.total));
  const trendTotal = data.trend.reduce((sum, d) => sum + d.total, 0);

  return (
    <PageBody>
      <div className={styles.stats}>
        <Stat
          accent={pending > 0}
          hint={following > 0 ? `另有 ${following} 条跟进中` : '去处理'}
          href="/admin/leads"
          icon={<FormOutlined />}
          label="待处理咨询"
          value={pending}
        />
        <Stat
          hint={
            data.posts.draft > 0 ? `${data.posts.draft} 篇草稿` : '管理文章'
          }
          href="/admin/posts"
          icon={<FileTextOutlined />}
          label="已上线文章"
          value={data.posts.published}
        />
        <Stat
          hint={
            data.cases.draft > 0 ? `${data.cases.draft} 篇草稿` : '管理案例'
          }
          href="/admin/posts?view=cases"
          icon={<StarOutlined />}
          label="已上线案例"
          value={data.cases.published}
        />
        <Stat
          hint={
            data.pages.draft > 0 ? `${data.pages.draft} 个草稿` : '管理页面'
          }
          href="/admin/pages"
          icon={<FileOutlined />}
          label="已上线页面"
          value={data.pages.published}
        />
      </div>

      <div className={styles.columns}>
        <Card
          extra={<Link href="/admin/leads">全部咨询</Link>}
          title="最近的咨询"
        >
          {data.recentLeads.length === 0 ? (
            <Empty
              description="还没有咨询"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          ) : (
            <ul className={styles.leads}>
              {data.recentLeads.map((lead) => (
                <li key={lead.id}>
                  <div className={styles.leadHead}>
                    <strong>{displayName(lead)}</strong>
                    {lead.company && (
                      <span className={styles.muted}>{lead.company}</span>
                    )}
                    <Tag
                      color={LEAD_STATUS_BADGE_COLORS[lead.status]}
                      style={{ marginInlineStart: 'auto', marginInlineEnd: 0 }}
                      variant="filled"
                    >
                      {LEAD_STATUS_LABELS[lead.status]}
                    </Tag>
                  </div>
                  {lead.message && (
                    <p className={styles.leadText}>{lead.message}</p>
                  )}
                  <time className={styles.muted}>
                    {dayjs(lead.createdAt).format('YYYY-MM-DD HH:mm')}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className={styles.side}>
          <Card title={`近 ${data.trend.length} 天咨询 · 共 ${trendTotal} 条`}>
            {/* 每天一根柱子；没有咨询的日子留一条细线 */}
            <div className={styles.chart}>
              {data.trend.map((day) => (
                <div
                  className={styles.bar}
                  key={day.date}
                  title={`${day.date}：${day.total} 条`}
                >
                  <span
                    style={{
                      height: `${Math.max(3, (day.total / peak) * 100)}%`,
                      opacity: day.total > 0 ? 1 : 0.25,
                    }}
                  />
                </div>
              ))}
            </div>
            <div className={styles.chartAxis}>
              <span>{dayjs(data.trend[0]?.date).format('MM-DD')}</span>
              <span>{dayjs(data.trend.at(-1)?.date).format('MM-DD')}</span>
            </div>
          </Card>

          <Card title="常用操作">
            <div className={styles.shortcuts}>
              <Link href="/admin/posts">
                <Button block icon={<PlusOutlined />}>
                  写文章
                </Button>
              </Link>
              <Link href="/admin/posts?view=cases">
                <Button block icon={<PlusOutlined />}>
                  添加案例
                </Button>
              </Link>
              <Link href="/admin/setting">
                <Button block icon={<SettingOutlined />}>
                  门户设置
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </PageBody>
  );
}
