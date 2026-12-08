/** 中文语言包；键结构即 Messages 类型，其他语言须保持一致 */
export const zh = {
  nav: {
    switchTo: 'EN',
    switchLabel: 'Switch to English',
  },
  footer: {
    explore: '导航',
    contact: '联系',
    follow: '关注',
  },
  home: {
    viewAll: '查看全部',
  },
  posts: {
    title: '新闻动态',
    subtitle: '公司、行业与政策动态。',
    pageTitle: '新闻动态 - 第 {page} 页',
    all: '全部',
    categories: '分类',
    empty: '暂无内容。',
    back: '← 全部动态',
    older: '← 上一篇',
    newer: '下一篇 →',
    more: '更多动态',
  },
  pagination: {
    label: '分页',
    previous: '上一页',
    next: '下一页',
  },
  contact: {
    metaTitle: '联系我们',
    eyebrow: '联系',
    title: '开始合作',
    lead: '告诉我们你的品类、数量和交期，我们会尽快回复。',
    email: '邮箱',
    address: '地址',
    fields: {
      firstName: '名',
      lastName: '姓',
      email: '邮箱',
      phone: '电话',
      company: '公司',
      jobTitle: '职位',
      message: '需求说明',
    },
    required: '此项为必填。',
    invalidEmail: '请输入有效的邮箱地址。',
    submit: '提交',
    submitting: '提交中…',
    failed: '提交失败，请稍后再试。',
    successTitle: '已收到',
    successText: '感谢联系，我们会尽快回复。',
    again: '再提交一条',
  },
  status: {
    notFoundTitle: '页面不存在',
    notFoundText: '你访问的页面不存在，或已被移动。',
    errorCode: '出错了',
    errorTitle: '页面加载失败',
    errorText: '加载此页面时发生意外错误，请重试。',
    retry: '重试',
    home: '返回首页',
    browse: '查看动态',
  },
};

export type Messages = typeof zh;
