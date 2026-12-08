import { h2, html, p, ul } from './html';

/** 「关于我们」单页（/about-us）。通用介绍，不含具体客户、数字与资质 */
export const ABOUT = {
  slug: 'about-us',
  title: '关于我们',
  summary: '星芸启从事本地与跨境贸易，提供采购、进出口、报关与物流服务。',
  content: html(
    p(
      '星芸启是一家从事本地与跨境贸易的公司。我们帮客户把货从产地送到买家手里，中间的找货、验货、报关和运输由同一个团队跟进。',
    ),
    h2('我们做什么'),
    ul([
      '本地贸易：本地货源采购、批发与分销。',
      '跨境进出口：进口与出口代理，对接海外买家和供应商。',
      '报关与物流：单证、清关、仓储与运输全程跟进。',
      '采购代理：按需找厂、验货、议价与跟单。',
    ]),
    h2('我们怎么做'),
    p(
      '每一单都按四步走：需求沟通、寻源报价、通关运输、交付结算。每一步有明确的负责人和交付物，客户随时知道货在哪一步。',
    ),
    h2('联系我们'),
    p('如果你有采购或出货的需求，欢迎通过联系页面告诉我们品类、数量和交期。'),
  ),
  translations: {
    'en-US': {
      title: 'About Us',
      summary:
        'XINGYUNQI is a local and cross-border trading company offering sourcing, import and export, customs and logistics.',
      content: html(
        p(
          'XINGYUNQI is a local and cross-border trading company. We help clients move goods from origin to buyer, with sourcing, inspection, customs and transport followed by one team.',
        ),
        h2('What we do'),
        ul([
          'Local trade: local sourcing, wholesale and distribution.',
          'Cross-border trade: import and export agency, connecting overseas buyers and suppliers.',
          'Customs & logistics: documents, clearance, warehousing and transport, followed end to end.',
          'Sourcing agent: factory search, inspection, negotiation and order follow-up.',
        ]),
        h2('How we work'),
        p(
          'Every order follows four steps: brief, source, ship, deliver. Each step has a clear owner and deliverable, so clients always know where their goods are.',
        ),
        h2('Contact'),
        p(
          'If you have a sourcing or shipping need, tell us the product, volume and timeline through the contact page.',
        ),
      ),
    },
  },
  isPublished: true,
};
