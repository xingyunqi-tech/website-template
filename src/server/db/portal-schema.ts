import { index, serial } from 'drizzle-orm/pg-core';
import type { LeadSource, LeadStatus } from '@/types/enums';
import { user } from './auth-schema';
import { createTable } from './table-creator';

// 线索表，source 区分表单来源
export const leads = createTable(
  'lead',
  (d) => ({
    id: serial('id').primaryKey(),
    source: d.varchar({ length: 32 }).$type<LeadSource>().notNull(),
    status: d
      .varchar({ length: 32 })
      .$type<LeadStatus>()
      .notNull()
      .default('new'),
    firstName: d.varchar('first_name', { length: 128 }).notNull(),
    lastName: d.varchar('last_name', { length: 128 }).notNull(),
    email: d.varchar({ length: 512 }).notNull(),
    company: d.varchar({ length: 256 }),
    jobTitle: d.varchar('job_title', { length: 256 }),
    phone: d.varchar({ length: 64 }),
    message: d.text(),
    ip: d.text(),
    // 通知邮件发送状态：pending（待发送）/ sent（已发送）/ failed（发送失败）
    // 用于运营在 admin/leads 列表看到 email 是否成功通知，失败时可手动补发或排查。
    emailSendStatus: d
      .varchar('email_send_status', { length: 16 })
      .notNull()
      .default('pending'),
    emailError: d.text('email_error'),
    emailSentAt: d.timestamp('email_sent_at', { withTimezone: true }),
    createdAt: d
      .timestamp('created_at', { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  }),
  (t) => [
    index('lead_source_idx').on(t.source),
    index('lead_status_idx').on(t.status),
    index('lead_created_at_idx').on(t.createdAt),
    index('lead_email_send_status_idx').on(t.emailSendStatus),
  ],
);

// 文章
export const posts = createTable(
  'post',
  (d) => ({
    id: serial('id').primaryKey(),
    title: d.varchar({ length: 512 }).notNull(),
    publishedAt: d.timestamp('published_at', { withTimezone: true }).notNull(),
    content: d.text(), // 富文本 HTML
    summary: d.varchar({ length: 512 }),
    coverImage: d.text('cover_image'),
    isPublished: d.boolean('is_published').notNull().default(false),
    createdAt: d
      .timestamp('created_at', { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: d
      .timestamp('updated_at', { withTimezone: true })
      .$onUpdate(() => new Date()),
  }),
  (t) => [
    index('post_published_at_idx').on(t.publishedAt),
    index('post_is_published_idx').on(t.isPublished),
  ],
);

export const userProfiles = createTable('user_profile', (d) => ({
  userId: d
    .text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  displayName: d.varchar('display_name', { length: 256 }),
  avatar: d.text(),
  bio: d.text(),
  updatedAt: d
    .timestamp('updated_at', { withTimezone: true })
    .$onUpdate(() => new Date()),
}));
