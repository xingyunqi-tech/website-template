import type { ConfigSchema } from '@/lib/config-schema';

export const frontendConfigSchema = {
  basic: {
    type: 'object',
    title: '基础配置',
    properties: {
      systemTitle: {
        type: 'string',
        title: '系统标题',
        description: '显示在头部和浏览器标签页的系统名称，支持多语言配置',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '星芸启', 'en-US': 'XINGYUNQI' },
      },
      defaultPage: {
        type: 'string',
        title: '默认页面',
        description: '登录后默认跳转的页面路径',
        defaultValue: '/admin',
      },
      logoImage: {
        type: 'string',
        title: 'Logo',
        description: '上传系统 Logo 图片，存储为 URL',
        inputType: 'image',
        uploadModule: 'portal',
        defaultValue: '',
      },
      primaryColor: {
        type: 'string',
        title: '主题色',
        description:
          '门户与后台主题色，注入到 CSS 变量 --portal-primary 与 antd colorPrimary',
        inputType: 'color',
        defaultValue: '#ff7a1a',
      },
    },
  },
  nav: {
    type: 'object',
    title: '导航配置',
    description: '门户顶部导航菜单',
    properties: {
      links: {
        type: 'array',
        title: '菜单项',
        items: {
          type: 'object',
          title: '菜单项',
          properties: {
            label: {
              type: 'string',
              title: '名称',
              inputType: 'i18n',
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            href: {
              type: 'string',
              title: '链接',
              inputType: 'link',
              defaultValue: '/',
            },
          },
        },
        defaultValue: [
          { label: { 'zh-CN': '首页', 'en-US': 'Home' }, href: '/' },
          {
            label: { 'zh-CN': '方案', 'en-US': 'Process' },
            href: '/process',
          },
          {
            label: { 'zh-CN': '业务', 'en-US': 'Business' },
            href: '/business',
          },
          { label: { 'zh-CN': '案例', 'en-US': 'Cases' }, href: '/cases' },
          { label: { 'zh-CN': '动态', 'en-US': 'News' }, href: '/posts' },
          { label: { 'zh-CN': '关于', 'en-US': 'About' }, href: '/about-us' },
          { label: { 'zh-CN': '联系', 'en-US': 'Contact' }, href: '/contact' },
        ],
      },
      ctaText: {
        type: 'string',
        title: '右侧按钮文字',
        description: '留空则不显示',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '获取报价', 'en-US': 'Get a quote' },
      },
      ctaHref: {
        type: 'string',
        title: '右侧按钮链接',
        inputType: 'link',
        defaultValue: '/contact',
      },
    },
  },
  home: {
    type: 'object',
    title: '首页配置',
    description: '首页按区块从上到下渲染，关闭开关即隐藏该区块',
    properties: {
      hero: {
        type: 'object',
        title: '首屏 Hero',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
          eyebrow: {
            type: 'string',
            title: '标题上方小字',
            inputType: 'i18n',
            defaultValue: {
              'zh-CN': '本地与跨境贸易',
              'en-US': 'Local & cross-border trade',
            },
          },
          title: {
            type: 'string',
            title: '主标题',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '通达全球', 'en-US': 'Go global' },
            span: 24,
          },
          tagline: {
            type: 'string',
            title: '标语',
            description: '主标题下方的一行大字，留空则不显示',
            inputType: 'i18n',
            defaultValue: {
              'zh-CN': 'Local roots. Global routes.',
              'en-US': 'Local roots. Global routes.',
            },
            span: 24,
          },
          subtitle: {
            type: 'string',
            title: '副标题',

            inputType: 'i18n',
            rows: 3,
            defaultValue: {
              'zh-CN':
                '从本地采购与分销，到跨境进出口、报关与物流，一个团队把货从产地送到买家手里。',
              'en-US':
                'From local sourcing and distribution to cross-border import, export, customs and logistics — one team moves your goods from origin to buyer.',
            },
            span: 24,
          },
          backgroundImage: {
            type: 'string',
            title: '背景图',
            description: '建议 1920x1080，留空使用渐变背景',
            inputType: 'image',
            uploadModule: 'portal',
            defaultValue: '',
            span: 24,
          },
          primaryText: {
            type: 'string',
            title: '主按钮文字',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '获取报价', 'en-US': 'Get a quote' },
          },
          primaryHref: {
            type: 'string',
            title: '主按钮链接',
            defaultValue: '/contact',
          },
          secondaryText: {
            type: 'string',
            title: '次按钮文字',
            description: '留空则不显示',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '查看动态', 'en-US': 'Read the news' },
          },
          secondaryHref: {
            type: 'string',
            title: '次按钮链接',
            defaultValue: '/posts',
          },
        },
      },
      story: {
        type: 'object',
        title: '滚动四幕',
        description: '首屏之后随滚动依次出现，与 3D 集装箱的镜头一一对应',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
          box: {
            type: 'object',
            title: '第 1 幕 · 侧面',
            properties: {
              kicker: {
                type: 'string',
                title: '小标题',
                inputType: 'i18n',
                defaultValue: {
                  'zh-CN': '01 — 不只是箱子',
                  'en-US': '01 — Not just a box',
                },
              },
              title: {
                type: 'string',
                title: '标题',

                inputType: 'i18n',
                rows: 2,
                defaultValue: {
                  'zh-CN': '不只是\n一个箱子。',
                  'en-US': 'Not just\na box.',
                },
                span: 24,
              },
              text: {
                type: 'string',
                title: '说明',

                inputType: 'i18n',
                rows: 3,
                defaultValue: {
                  'zh-CN':
                    '它背后是一条完整的链路：找货、验货、报关、运输、交付。',
                  'en-US':
                    'Behind it is the whole chain: sourcing, inspection, customs, shipping and delivery.',
                },
                span: 24,
              },
            },
          },
          open: {
            type: 'object',
            title: '第 2 幕 · 开箱',
            properties: {
              kicker: {
                type: 'string',
                title: '小标题',
                inputType: 'i18n',
                defaultValue: {
                  'zh-CN': '02 — 采购代理',
                  'en-US': '02 — Sourcing',
                },
              },
              title: {
                type: 'string',
                title: '标题',

                inputType: 'i18n',
                rows: 2,
                defaultValue: {
                  'zh-CN': '打开，是你的货。',
                  'en-US': "Open it.\nIt's your cargo.",
                },
                span: 24,
              },
              text: {
                type: 'string',
                title: '说明',

                inputType: 'i18n',
                rows: 3,
                defaultValue: {
                  'zh-CN': '按需找厂、验货、议价与跟单，装箱前每一件都对得上。',
                  'en-US':
                    'We find factories, inspect goods, negotiate and follow every order, so each piece is checked before loading.',
                },
                span: 24,
              },
              linkText: {
                type: 'string',
                title: '按钮文字',
                description: '留空则不显示',
                inputType: 'i18n',
                defaultValue: {
                  'zh-CN': '看全部业务',
                  'en-US': 'See what we do',
                },
              },
              linkHref: {
                type: 'string',
                title: '按钮链接',
                inputType: 'link',
                defaultValue: '/business',
              },
            },
          },
          stack: {
            type: 'object',
            title: '第 3 幕 · 堆叠',
            properties: {
              kicker: {
                type: 'string',
                title: '小标题',
                inputType: 'i18n',
                defaultValue: {
                  'zh-CN': '03 — 本地与跨境',
                  'en-US': '03 — Local & cross-border',
                },
              },
              title: {
                type: 'string',
                title: '标题',

                inputType: 'i18n',
                rows: 2,
                defaultValue: {
                  'zh-CN': '一箱，\n到一整船。',
                  'en-US': 'One box\nto a full ship.',
                },
                span: 24,
              },
              text: {
                type: 'string',
                title: '说明',

                inputType: 'i18n',
                rows: 3,
                defaultValue: {
                  'zh-CN': '从一箱货到整批订单，本地与跨境由同一个团队跟进。',
                  'en-US':
                    'From a single box to a full shipment, one team follows both local and cross-border orders.',
                },
                span: 24,
              },
              linkText: {
                type: 'string',
                title: '按钮文字',
                description: '留空则不显示',
                inputType: 'i18n',
                defaultValue: { 'zh-CN': '看案例', 'en-US': 'See cases' },
              },
              linkHref: {
                type: 'string',
                title: '按钮链接',
                inputType: 'link',
                defaultValue: '/cases',
              },
            },
          },
          process: {
            type: 'object',
            title: '第 4 幕 · 图纸',
            description: '步骤取自「方案页」的流程步骤',
            properties: {
              kicker: {
                type: 'string',
                title: '小标题',
                inputType: 'i18n',
                defaultValue: { 'zh-CN': '04 — 方案', 'en-US': '04 — Process' },
              },
              title: {
                type: 'string',
                title: '标题',

                inputType: 'i18n',
                rows: 2,
                defaultValue: {
                  'zh-CN': '一单货，\n四步走。',
                  'en-US': 'One shipment,\nfour steps.',
                },
                span: 24,
              },
              linkText: {
                type: 'string',
                title: '按钮文字',
                description: '留空则不显示',
                inputType: 'i18n',
                defaultValue: {
                  'zh-CN': '查看完整方案',
                  'en-US': 'See the full process',
                },
              },
              linkHref: {
                type: 'string',
                title: '按钮链接',
                inputType: 'link',
                defaultValue: '/process',
              },
            },
          },
        },
      },
      features: {
        type: 'object',
        title: '业务概览',
        description: '卡片内容取自「业务页」的业务列表',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
          title: {
            type: 'string',
            title: '区块标题',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '我们做什么', 'en-US': 'What we do' },
          },
          subtitle: {
            type: 'string',
            title: '区块副标题',
            inputType: 'i18n',
            defaultValue: {
              'zh-CN': '四项业务，一个团队。',
              'en-US': 'Four lines of business, one team.',
            },
          },
        },
      },
      stats: {
        type: 'object',
        title: '数据亮点',
        properties: {
          // 默认关闭：指标须填真实数据后再启用
          enabled: { type: 'boolean', title: '启用', defaultValue: false },
          items: {
            type: 'array',
            title: '指标',
            items: {
              type: 'object',
              title: '指标',
              properties: {
                value: { type: 'string', title: '数值', defaultValue: '' },
                label: {
                  type: 'string',
                  title: '说明',
                  inputType: 'i18n',
                  defaultValue: { 'zh-CN': '', 'en-US': '' },
                },
              },
            },
            defaultValue: [],
          },
        },
      },
      latestPosts: {
        type: 'object',
        title: '最新文章',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
          title: {
            type: 'string',
            title: '区块标题',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '新闻动态', 'en-US': 'Latest news' },
          },
          count: {
            type: 'number',
            title: '展示数量',
            min: 1,
            max: 6,
            defaultValue: 3,
          },
        },
      },
      cta: {
        type: 'object',
        title: '底部行动号召',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
          title: {
            type: 'string',
            title: '标题',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '开始合作', 'en-US': "Let's trade" },
            span: 24,
          },
          description: {
            type: 'string',
            title: '描述',

            inputType: 'i18n',
            rows: 3,
            defaultValue: {
              'zh-CN': '告诉我们你的需求，我们会尽快回复。',
              'en-US':
                'Tell us what you need and we will get back to you shortly.',
            },
            span: 24,
          },
          buttonText: {
            type: 'string',
            title: '按钮文字',
            inputType: 'i18n',
            defaultValue: { 'zh-CN': '获取报价', 'en-US': 'Get a quote' },
          },
          buttonHref: {
            type: 'string',
            title: '按钮链接',
            defaultValue: '/contact',
          },
        },
      },
    },
  },
  process: {
    type: 'object',
    title: '方案页',
    description: '/process：流程步骤与按场景的方案',
    properties: {
      kicker: {
        type: 'string',
        title: '小标题',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '方案', 'en-US': 'Process' },
      },
      title: {
        type: 'string',
        title: '标题',
        inputType: 'i18n',
        rows: 2,
        span: 24,
        defaultValue: {
          'zh-CN': '一单货，\n四步走。',
          'en-US': 'One shipment,\nfour steps.',
        },
      },
      subtitle: {
        type: 'string',
        title: '副标题',
        inputType: 'i18n',
        rows: 2,
        span: 24,
        defaultValue: {
          'zh-CN': '从需求到交付，每一步都有人跟。',
          'en-US': 'From brief to delivery, someone follows every step.',
        },
      },
      steps: {
        type: 'array',
        title: '流程步骤',
        description: '首页第 4 幕也使用这里的步骤名称',
        items: {
          type: 'object',
          title: '步骤',
          properties: {
            title: {
              type: 'string',
              title: '名称',
              inputType: 'i18n',
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            description: {
              type: 'string',
              title: '说明',
              inputType: 'i18n',
              rows: 2,
              span: 24,
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            points: {
              type: 'string',
              title: '要点',
              inputType: 'i18n',
              rows: 3,
              description: '每行一条',
              span: 24,
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
          },
        },
        defaultValue: [
          {
            title: { 'zh-CN': '需求沟通', 'en-US': 'Brief' },
            description: {
              'zh-CN': '明确品类、数量、预算与交期。',
              'en-US': 'Agree on product, volume, budget and timeline.',
            },
            points: {
              'zh-CN': '品类与规格\n数量与预算\n交期与目的地',
              'en-US':
                'Product and specs\nVolume and budget\nTimeline and destination',
            },
          },
          {
            title: { 'zh-CN': '寻源报价', 'en-US': 'Source' },
            description: {
              'zh-CN': '匹配供应商，比价并确认样品。',
              'en-US': 'Match suppliers, compare quotes and confirm samples.',
            },
            points: {
              'zh-CN': '供应商筛选\n报价对比\n打样确认',
              'en-US': 'Supplier shortlist\nQuote comparison\nSample approval',
            },
          },
          {
            title: { 'zh-CN': '通关运输', 'en-US': 'Ship' },
            description: {
              'zh-CN': '单证、报关、订舱与在途跟踪。',
              'en-US': 'Documents, customs, booking and in-transit tracking.',
            },
            points: {
              'zh-CN': '单证准备\n报关清关\n订舱与跟踪',
              'en-US': 'Documents\nCustoms clearance\nBooking and tracking',
            },
          },
          {
            title: { 'zh-CN': '交付结算', 'en-US': 'Deliver' },
            description: {
              'zh-CN': '到货验收、结算与售后支持。',
              'en-US': 'Receiving, settlement and after-sales support.',
            },
            points: {
              'zh-CN': '到货验收\n结算对账\n售后跟进',
              'en-US':
                'Receiving inspection\nSettlement\nAfter-sales follow-up',
            },
          },
        ],
      },
      solutionsTitle: {
        type: 'string',
        title: '方案段标题',
        inputType: 'i18n',
        defaultValue: {
          'zh-CN': '按场景定方案',
          'en-US': 'Solutions by scenario',
        },
      },
      solutions: {
        type: 'array',
        title: '方案',
        description: '留空则不显示这一段',
        items: {
          type: 'object',
          title: '方案',
          properties: {
            name: {
              type: 'string',
              title: '名称',
              inputType: 'i18n',
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            audience: {
              type: 'string',
              title: '适用客户',
              inputType: 'i18n',
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            description: {
              type: 'string',
              title: '说明',
              inputType: 'i18n',
              rows: 2,
              span: 24,
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
          },
        },
        defaultValue: [
          {
            name: { 'zh-CN': '小批量试单', 'en-US': 'Trial orders' },
            audience: {
              'zh-CN': '首次合作、新品测试',
              'en-US': 'First orders and new products',
            },
            description: {
              'zh-CN':
                '先用小批量把找货、验货、发运的流程走通，确认没问题再放大。',
              'en-US':
                'Start small to prove sourcing, inspection and shipping end to end, then scale up.',
            },
          },
          {
            name: { 'zh-CN': '整柜出口', 'en-US': 'Full-container export' },
            audience: {
              'zh-CN': '出货稳定的卖家',
              'en-US': 'Sellers with steady volume',
            },
            description: {
              'zh-CN': '订舱、报关、运输一并安排，按固定节奏出货。',
              'en-US':
                'Booking, customs and transport arranged together, shipped on a steady schedule.',
            },
          },
          {
            name: { 'zh-CN': '一站式代采', 'en-US': 'End-to-end sourcing' },
            audience: { 'zh-CN': '海外买家', 'en-US': 'Overseas buyers' },
            description: {
              'zh-CN':
                '找厂、验货、集货、发运由我们统一跟进，买家只对接一个团队。',
              'en-US':
                'We handle factory search, inspection, consolidation and shipping, so buyers deal with one team.',
            },
          },
        ],
      },
    },
  },
  business: {
    type: 'object',
    title: '业务页',
    description: '/business：各项业务的说明',
    properties: {
      kicker: {
        type: 'string',
        title: '小标题',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '业务', 'en-US': 'Business' },
      },
      title: {
        type: 'string',
        title: '标题',
        inputType: 'i18n',
        span: 24,
        defaultValue: { 'zh-CN': '我们做什么', 'en-US': 'What we do' },
      },
      subtitle: {
        type: 'string',
        title: '副标题',
        inputType: 'i18n',
        rows: 2,
        span: 24,
        defaultValue: {
          'zh-CN': '四项业务，一个团队。',
          'en-US': 'Four lines of business, one team.',
        },
      },
      items: {
        type: 'array',
        title: '业务',
        description: '首页「业务概览」也使用这里的名称与说明',
        items: {
          type: 'object',
          title: '业务',
          properties: {
            title: {
              type: 'string',
              title: '名称',
              inputType: 'i18n',
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            description: {
              type: 'string',
              title: '说明',
              inputType: 'i18n',
              rows: 2,
              span: 24,
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            points: {
              type: 'string',
              title: '要点',
              inputType: 'i18n',
              rows: 3,
              description: '每行一条',
              span: 24,
              defaultValue: { 'zh-CN': '', 'en-US': '' },
            },
            image: {
              type: 'string',
              title: '配图',
              inputType: 'image',
              uploadModule: 'portal',
              defaultValue: '',
              span: 24,
            },
          },
        },
        defaultValue: [
          {
            title: { 'zh-CN': '本地贸易', 'en-US': 'Local trade' },
            description: {
              'zh-CN': '本地货源采购、批发与分销。',
              'en-US': 'Local sourcing, wholesale and distribution.',
            },
            points: {
              'zh-CN': '货源采购\n批发供货\n本地分销',
              'en-US': 'Sourcing\nWholesale supply\nLocal distribution',
            },
            image: '',
          },
          {
            title: { 'zh-CN': '跨境进出口', 'en-US': 'Cross-border trade' },
            description: {
              'zh-CN': '进口与出口代理，对接海外买家和供应商。',
              'en-US':
                'Import and export agency, connecting overseas buyers and suppliers.',
            },
            points: {
              'zh-CN': '出口代理\n进口代理\n海外买家对接',
              'en-US': 'Export agency\nImport agency\nOverseas buyer matching',
            },
            image: '',
          },
          {
            title: { 'zh-CN': '报关与物流', 'en-US': 'Customs & logistics' },
            description: {
              'zh-CN': '单证、清关、仓储与运输全程跟进。',
              'en-US':
                'Documents, clearance, warehousing and transport, followed end to end.',
            },
            points: {
              'zh-CN': '单证与报关\n仓储\n海运 / 空运 / 陆运',
              'en-US':
                'Documents and customs\nWarehousing\nSea / air / land freight',
            },
            image: '',
          },
          {
            title: { 'zh-CN': '采购代理', 'en-US': 'Sourcing agent' },
            description: {
              'zh-CN': '按需找厂、验货、议价与跟单。',
              'en-US':
                'Factory search, inspection, negotiation and order follow-up.',
            },
            points: {
              'zh-CN': '找厂与比价\n验货\n跟单',
              'en-US': 'Factory search and quotes\nInspection\nOrder follow-up',
            },
            image: '',
          },
        ],
      },
    },
  },
  cases: {
    type: 'object',
    title: '案例页',
    description: '/cases：展示指定分类下的文章',
    properties: {
      kicker: {
        type: 'string',
        title: '小标题',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '案例', 'en-US': 'Cases' },
      },
      title: {
        type: 'string',
        title: '标题',
        inputType: 'i18n',
        rows: 2,
        span: 24,
        defaultValue: {
          'zh-CN': '货到了，\n才算数。',
          'en-US': 'Delivered is\nwhat counts.',
        },
      },
      subtitle: {
        type: 'string',
        title: '副标题',
        inputType: 'i18n',
        rows: 2,
        span: 24,
        defaultValue: {
          'zh-CN': '每个案例都写清品类、路线和结果。',
          'en-US': 'Each case states the product, the route and the result.',
        },
      },
      category: {
        type: 'string',
        title: '文章分类别名',
        description: '该分类下已发布的文章会作为案例展示',
        defaultValue: 'cases',
      },
    },
  },
  seo: {
    type: 'object',
    title: 'SEO 配置',
    description: '门户站默认元信息，被各页面 metadata 继承',
    properties: {
      defaultTitle: {
        type: 'string',
        title: '默认标题',
        description: '当页面没有自己的 title 时使用，支持多语言',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '星芸启', 'en-US': 'XINGYUNQI' },
      },
      defaultDescription: {
        type: 'string',
        title: '默认描述',
        description: 'meta description / OpenGraph description',
        inputType: 'i18n',
        defaultValue: {
          'zh-CN': '星芸启：本地与跨境贸易，采购、进出口、报关与物流。',
          'en-US':
            'XINGYUNQI — local and cross-border trade: sourcing, import, export, customs and logistics.',
        },
        span: 24,
      },
      keywords: {
        type: 'array',
        title: '关键词',
        description: '回车添加，将作为 meta keywords 输出',
        items: { type: 'string', title: '关键词' },
        defaultValue: [],
        span: 24,
      },
      ogImage: {
        type: 'string',
        title: 'OG Image',
        description: '社交分享时使用的预览图，建议 1200x630',
        inputType: 'image',
        uploadModule: 'portal',
        defaultValue: '',
        span: 24,
      },
    },
  },
  footer: {
    type: 'object',
    title: '页脚配置',
    description: '门户页脚展示信息',
    properties: {
      tagline: {
        type: 'string',
        title: 'Slogan',
        inputType: 'i18n',
        defaultValue: {
          'zh-CN': '本地与跨境贸易',
          'en-US': 'Local & cross-border trade',
        },
      },
      address: {
        type: 'string',
        title: '地址',
        description: '支持换行（输入 \\n 或多行文本）',

        inputType: 'i18n',
        rows: 3,
        defaultValue: { 'zh-CN': '', 'en-US': '' },
        span: 24,
      },
      copyright: {
        type: 'string',
        title: '版权信息',
        inputType: 'i18n',
        defaultValue: { 'zh-CN': '© 2026 星芸启', 'en-US': '© 2026 XINGYUNQI' },
        span: 24,
      },
      icp: {
        type: 'string',
        title: 'ICP 备案号',
        description: '中国大陆访问需要展示',
        defaultValue: '',
      },
      icpLink: {
        type: 'string',
        title: 'ICP 链接',
        inputType: 'url',
        defaultValue: 'https://beian.miit.gov.cn/',
      },
    },
  },
  social: {
    type: 'object',
    title: '社交媒体',
    description: '展示在页脚的社交链接，留空则不显示',
    properties: {
      email: {
        type: 'string',
        title: '联系邮箱',
        description: '页脚 mailto 链接的邮箱地址',
        defaultValue: '',
      },
      linkedin: {
        type: 'string',
        title: 'LinkedIn',
        inputType: 'url',
        defaultValue: '',
      },
      x: {
        type: 'string',
        title: 'X / Twitter',
        inputType: 'url',
        defaultValue: '',
      },
      youtube: {
        type: 'string',
        title: 'YouTube',
        inputType: 'url',
        defaultValue: '',
      },
      weibo: {
        type: 'string',
        title: '微博',
        inputType: 'url',
        defaultValue: '',
      },
    },
  },
} as const satisfies ConfigSchema;
