'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  App,
  Badge,
  Button,
  Descriptions,
  Drawer,
  Input,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useState } from 'react';
import { EllipsisCell } from '@/components/antd/EllipsisCell';
import {
  LEAD_EMAIL_STATUS_BADGE_COLORS,
  LEAD_EMAIL_STATUS_LABELS,
  LEAD_STATUS_BADGE_COLORS,
  LEAD_STATUS_LABELS,
  LEAD_STATUSES,
  type LeadEmailStatus,
  type LeadStatus,
  toSelectOptions,
} from '@/constants/leads';
import dayjs from '@/lib/dayjs';
import { exportToXlsx, type XlsxColumn } from '@/lib/export-xlsx';
import { type RouterOutputs, useTRPC } from '@/lib/trpc/react';

const { Text } = Typography;
const { Search } = Input;

type Lead = RouterOutputs['leads']['adminList']['items'][number];

const LEAD_EXPORT_COLUMNS: XlsxColumn<Lead>[] = [
  {
    header: '状态',
    accessor: (r) => LEAD_STATUS_LABELS[r.status as LeadStatus] ?? r.status,
  },
  { header: '姓名', accessor: (r) => `${r.firstName} ${r.lastName}` },
  { header: '邮箱', dataIndex: 'email' },
  { header: '公司', dataIndex: 'company' },
  { header: '职位', dataIndex: 'jobTitle' },
  { header: '电话', dataIndex: 'phone' },
  { header: '留言', dataIndex: 'message' },
  {
    header: '提交时间',
    accessor: (r) => dayjs(r.createdAt).format('YYYY-MM-DD HH:mm:ss'),
  },
];

const LEADS_PAGE_SIZE = 20;

export default function AdminLeadsView() {
  const trpc = useTRPC();
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<LeadStatus | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [exporting, setExporting] = useState(false);

  const { data, isLoading, refetch } = useQuery(
    trpc.leads.adminList.queryOptions({
      page,
      pageSize: LEADS_PAGE_SIZE,
      search: search || undefined,
      status,
    }),
  );

  const exportMutation = useMutation(
    trpc.leads.adminExportAll.mutationOptions(),
  );

  const updateStatus = useMutation(
    trpc.leads.adminUpdateStatus.mutationOptions({
      onSuccess: (_, vars) => {
        message.success('状态已更新');
        // 更新抽屉内选中记录的状态，无需关闭
        setSelected((prev) =>
          prev && prev.id === vars.id ? { ...prev, status: vars.status } : prev,
        );
        void refetch();
      },
      onError: () => message.error('更新失败'),
    }),
  );

  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const rows: Lead[] = [];
      let cursor: number | undefined;
      do {
        const batch = await exportMutation.mutateAsync({
          search: search || undefined,
          status,
          cursor,
        });
        rows.push(...(batch.items as Lead[]));
        cursor = batch.nextCursor;
      } while (cursor !== undefined);
      await exportToXlsx({
        filename: 'leads',
        sheetName: '用户咨询',
        columns: LEAD_EXPORT_COLUMNS,
        rows,
      });
    } catch {
      message.error('导出失败');
    } finally {
      setExporting(false);
    }
  };

  const columns: ColumnsType<Lead> = [
    {
      title: '#',
      width: 56,
      align: 'center',
      render: (_, __, idx) => (page - 1) * LEADS_PAGE_SIZE + idx + 1,
    },
    {
      title: '姓名',
      render: (_, r) => `${r.firstName} ${r.lastName}`,
      width: 140,
    },
    {
      title: '公司',
      dataIndex: 'company',
      ellipsis: { showTitle: false },
      render: (v: string | null) => <EllipsisCell value={v} />,
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      ellipsis: { showTitle: false },
      render: (v: string) => <EllipsisCell value={v} />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (v: string) => (
        <Badge
          color={LEAD_STATUS_BADGE_COLORS[v as LeadStatus]}
          text={LEAD_STATUS_LABELS[v as LeadStatus] ?? v}
        />
      ),
    },
    {
      title: '通知邮件',
      dataIndex: 'emailSendStatus',
      width: 110,
      render: (v: LeadEmailStatus) => (
        <Badge
          color={LEAD_EMAIL_STATUS_BADGE_COLORS[v]}
          text={LEAD_EMAIL_STATUS_LABELS[v]}
        />
      ),
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      width: 150,
      render: (v: Date) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      width: 70,
      render: (_, r) => (
        <Button
          onClick={() => {
            setSelected(r);
            setDrawerOpen(true);
          }}
          size="small"
          type="link"
        >
          查看
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          marginBottom: 16,
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Space wrap>
          <Search
            allowClear
            onSearch={handleSearch}
            placeholder="搜索姓名 / 公司 / 邮箱"
            style={{ width: 240 }}
          />
          <Select
            allowClear
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={toSelectOptions(LEAD_STATUSES, LEAD_STATUS_LABELS)}
            placeholder="状态"
            style={{ width: 120 }}
          />
        </Space>
        <Space>
          <Text type="secondary">共 {data?.total ?? 0} 条</Text>
          <Button loading={exporting} onClick={handleExport}>
            导出 Excel
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={data?.items ?? []}
        loading={isLoading}
        pagination={{
          current: page,
          pageSize: LEADS_PAGE_SIZE,
          total: data?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
        rowKey="id"
        size="middle"
      />

      {/* 线索详情 —— 只读展示，保留 Drawer 交互模式 */}
      <Drawer
        extra={
          selected && (
            <Select
              loading={updateStatus.isPending}
              onChange={(v: LeadStatus) =>
                updateStatus.mutate({ id: selected.id, status: v })
              }
              options={toSelectOptions(LEAD_STATUSES, LEAD_STATUS_LABELS)}
              style={{ width: 120 }}
              value={selected.status}
            />
          )
        }
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        styles={{ wrapper: { width: 560 } }}
        title={
          selected ? `${selected.firstName} ${selected.lastName}` : '线索详情'
        }
      >
        {selected && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="状态">
              <Badge
                color={LEAD_STATUS_BADGE_COLORS[selected.status as LeadStatus]}
                text={
                  LEAD_STATUS_LABELS[selected.status as LeadStatus] ??
                  selected.status
                }
              />
            </Descriptions.Item>
            <Descriptions.Item label="姓名">
              {selected.firstName} {selected.lastName}
            </Descriptions.Item>
            <Descriptions.Item label="邮箱">{selected.email}</Descriptions.Item>
            {selected.company && (
              <Descriptions.Item label="公司">
                {selected.company}
              </Descriptions.Item>
            )}
            {selected.jobTitle && (
              <Descriptions.Item label="职位">
                {selected.jobTitle}
              </Descriptions.Item>
            )}
            {selected.phone && (
              <Descriptions.Item label="电话">
                {selected.phone}
              </Descriptions.Item>
            )}
            <Descriptions.Item label="提交时间">
              {dayjs(selected.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="通知邮件">
              <Badge
                color={LEAD_EMAIL_STATUS_BADGE_COLORS[selected.emailSendStatus]}
                text={LEAD_EMAIL_STATUS_LABELS[selected.emailSendStatus]}
              />
              {selected.emailSendStatus === 'failed' && selected.emailError && (
                <div style={{ marginTop: 4, wordBreak: 'break-word' }}>
                  <Text type="danger">{selected.emailError}</Text>
                </div>
              )}
            </Descriptions.Item>
            {selected.message && (
              <Descriptions.Item label="留言">
                <span style={{ whiteSpace: 'pre-wrap' }}>
                  {selected.message}
                </span>
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
