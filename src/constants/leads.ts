// 业务枚举集中定义。
// drizzle schema 字段为 varchar，值域不在 DB 层约束；
// zod schema、admin Select、Tag 颜色 / Label 都从这里派生，避免漂移。

export const LEAD_SOURCES = ['contact'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];
export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  contact: '联系我们',
};
export const LEAD_SOURCE_TAG_COLORS: Record<LeadSource, string> = {
  contact: 'purple',
};

export const LEAD_STATUSES = ['new', 'following', 'closed'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: '新建',
  following: '跟进中',
  closed: '已关闭',
};
export const LEAD_STATUS_BADGE_COLORS: Record<LeadStatus, string> = {
  new: 'blue',
  following: 'orange',
  closed: 'default',
};

// 新咨询通知邮件的发送状态
export type LeadEmailStatus = 'pending' | 'sent' | 'failed';
export const LEAD_EMAIL_STATUS_LABELS: Record<LeadEmailStatus, string> = {
  pending: '待发送',
  sent: '已发送',
  failed: '发送失败',
};
export const LEAD_EMAIL_STATUS_BADGE_COLORS: Record<LeadEmailStatus, string> = {
  pending: 'default',
  sent: 'green',
  failed: 'red',
};

// 导出咨询时每批读取的条数
export const LEAD_EXPORT_BATCH = 1000;

// 联系表单各字段的最大长度，表单与接口校验共用
export const LEAD_FIELD_MAX = {
  firstName: 128,
  lastName: 128,
  email: 512,
  phone: 64,
  company: 256,
  jobTitle: 256,
  message: 5000,
};

// 把 enum 数组转成 antd Select options
export function toSelectOptions<T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
): { value: T; label: string }[] {
  return values.map((v) => ({ value: v, label: labels[v] }));
}
