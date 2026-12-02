// 操作类型 → 中文名称映射（前后端共用，不可引入 server-only 模块）
// 凡新增 adminProcedure 的 mutation 都应在此登记，否则审计日志 UI 会显示原始 path。
export const ACTION_LABELS: Record<string, string> = {
  // 系统管理（sys）
  'sys.createUser': '创建用户',
  'sys.deleteUser': '删除用户',
  'sys.exportAuditLogs': '导出审计日志',
  'sys.purgeAuditLogs': '清理审计日志',
  'sys.setAuditPurgeConfig': '设置日志清理策略',

  // 门户配置（page）
  'page.saveFrontendConfig': '保存门户配置',

  // 用户咨询（leads）
  'leads.adminExportAll': '导出咨询线索',
  'leads.adminUpdateStatus': '更新线索状态',

  // 文章（posts）
  'posts.adminCreate': '创建文章',
  'posts.adminUpdate': '更新文章',
  'posts.adminDelete': '删除文章',
  'posts.adminTogglePublish': '切换文章发布状态',

  // 文章分类（postCategories）
  'postCategories.adminCreate': '创建文章分类',
  'postCategories.adminUpdate': '更新文章分类',
  'postCategories.adminDelete': '删除文章分类',

  // 单页（pages）
  'pages.adminCreate': '创建页面',
  'pages.adminUpdate': '更新页面',
  'pages.adminDelete': '删除页面',
  'pages.adminTogglePublish': '切换页面发布状态',
};
