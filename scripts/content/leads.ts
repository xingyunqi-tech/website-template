import type { LeadStatus } from '@/constants/leads';

/** 演示用的咨询记录：人名、公司均为虚构，邮箱用保留域名 example.com，电话为占位号码 */
export const LEADS: {
  status: LeadStatus;
  firstName: string;
  lastName: string;
  email: string;
  company?: string;
  phone?: string;
  message: string;
}[] = [
  {
    status: 'new',
    firstName: '思远',
    lastName: '陈',
    email: 'siyuan.chen@example.com',
    company: '某家居电商',
    phone: '+86 138 0000 0001',
    message:
      '我们想把三款收纳产品发到马来西亚试销，首单大约 2 个立方，想了解拼箱的流程和大概费用。',
  },
  {
    status: 'following',
    firstName: 'Lena',
    lastName: 'Hoffmann',
    email: 'lena.hoffmann@example.com',
    company: 'Example Outdoor GmbH',
    message:
      'We are looking for a sourcing partner for camping accessories, about 8 SKUs from different factories. Can you consolidate and ship to Hamburg?',
  },
  {
    status: 'following',
    firstName: '晓雯',
    lastName: '李',
    email: 'xiaowen.li@example.com',
    company: '某餐饮管理公司',
    phone: '+86 139 0000 0002',
    message:
      '门店的打包盒和纸袋想统一采购，目前有十几家店，希望按周配送。可以先发一份报价吗？',
  },
  {
    status: 'closed',
    firstName: 'Omar',
    lastName: 'Rahman',
    email: 'omar.rahman@example.com',
    company: 'Example Trading LLC',
    phone: '+971 50 000 0003',
    message:
      'Need one 40HQ of small kitchen appliances delivered before our promotion. Please advise lead time and required certification.',
  },
];
