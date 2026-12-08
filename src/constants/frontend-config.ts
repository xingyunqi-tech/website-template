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
            label: { type: 'string', title: '名称', defaultValue: '' },
            href: {
              type: 'string',
              title: '链接',
              inputType: 'link',
              defaultValue: '/',
            },
          },
        },
        defaultValue: [
          { label: 'Home', href: '/' },
          { label: 'Posts', href: '/posts' },
          { label: 'Contact', href: '/contact' },
        ],
      },
      ctaText: {
        type: 'string',
        title: '右侧按钮文字',
        description: '留空则不显示',
        defaultValue: 'Get in touch',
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
            defaultValue: '本地与跨境贸易 · Local & cross-border trade',
          },
          title: {
            type: 'string',
            title: '主标题',
            defaultValue: '通达全球',
            span: 24,
          },
          subtitle: {
            type: 'string',
            title: '副标题',
            inputType: 'textarea',
            description: '第一行以大字显示，换行后为正文',
            defaultValue:
              'Local roots. Global routes.\n从本地采购与分销，到跨境进出口、报关与物流，一个团队把货从产地送到买家手里。',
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
            defaultValue: '获取报价',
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
            defaultValue: '查看动态',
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
                defaultValue: '01 — Not just a box',
              },
              title: {
                type: 'string',
                title: '标题',
                inputType: 'textarea',
                defaultValue: '不只是\n一个箱子。',
                span: 24,
              },
              text: {
                type: 'string',
                title: '说明',
                inputType: 'textarea',
                defaultValue:
                  '它背后是一条完整的链路：找货、验货、报关、运输、交付。',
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
                defaultValue: '02 — Sourcing 采购代理',
              },
              title: {
                type: 'string',
                title: '标题',
                inputType: 'textarea',
                defaultValue: '打开，是你的货。',
                span: 24,
              },
              text: {
                type: 'string',
                title: '说明',
                inputType: 'textarea',
                defaultValue:
                  '按需找厂、验货、议价与跟单，装箱前每一件都对得上。',
                span: 24,
              },
              linkText: {
                type: 'string',
                title: '按钮文字',
                description: '留空则不显示',
                defaultValue: '',
              },
              linkHref: {
                type: 'string',
                title: '按钮链接',
                inputType: 'link',
                defaultValue: '/',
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
                defaultValue: '03 — Local & cross-border 本地与跨境',
              },
              title: {
                type: 'string',
                title: '标题',
                inputType: 'textarea',
                defaultValue: '一箱，\n到一整船。',
                span: 24,
              },
              text: {
                type: 'string',
                title: '说明',
                inputType: 'textarea',
                defaultValue: '',
                span: 24,
              },
              linkText: {
                type: 'string',
                title: '按钮文字',
                description: '留空则不显示',
                defaultValue: '',
              },
              linkHref: {
                type: 'string',
                title: '按钮链接',
                inputType: 'link',
                defaultValue: '/',
              },
            },
          },
          process: {
            type: 'object',
            title: '第 4 幕 · 图纸',
            properties: {
              kicker: {
                type: 'string',
                title: '小标题',
                defaultValue: '04 — Process 方案',
              },
              title: {
                type: 'string',
                title: '标题',
                inputType: 'textarea',
                defaultValue: '一单货，\n四步走。',
                span: 24,
              },
              steps: {
                type: 'array',
                title: '步骤',
                items: {
                  type: 'object',
                  title: '步骤',
                  properties: {
                    title: { type: 'string', title: '名称', defaultValue: '' },
                    label: {
                      type: 'string',
                      title: '英文标签',
                      defaultValue: '',
                    },
                  },
                },
                defaultValue: [
                  { title: '需求沟通', label: 'Brief' },
                  { title: '寻源报价', label: 'Source' },
                  { title: '通关运输', label: 'Ship' },
                  { title: '交付结算', label: 'Deliver' },
                ],
              },
              linkText: {
                type: 'string',
                title: '按钮文字',
                description: '留空则不显示',
                defaultValue: '',
              },
              linkHref: {
                type: 'string',
                title: '按钮链接',
                inputType: 'link',
                defaultValue: '/',
              },
            },
          },
        },
      },
      features: {
        type: 'object',
        title: '核心卖点',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
          title: {
            type: 'string',
            title: '区块标题',
            defaultValue: '我们做什么',
          },
          subtitle: {
            type: 'string',
            title: '区块副标题',
            defaultValue: 'What we do',
          },
          items: {
            type: 'array',
            title: '卖点',
            items: {
              type: 'object',
              title: '卖点',
              properties: {
                icon: {
                  type: 'string',
                  title: '图标',
                  description: '留空显示序号',
                  inputType: 'image',
                  uploadModule: 'portal',
                  defaultValue: '',
                  span: 24,
                },
                title: { type: 'string', title: '标题', defaultValue: '' },
                description: {
                  type: 'string',
                  title: '描述',
                  inputType: 'textarea',
                  defaultValue: '',
                  span: 24,
                },
              },
            },
            defaultValue: [
              {
                icon: '',
                title: '本地贸易',
                description: '本地货源采购、批发与分销。',
              },
              {
                icon: '',
                title: '跨境进出口',
                description: '进口与出口代理，对接海外买家和供应商。',
              },
              {
                icon: '',
                title: '报关与物流',
                description: '单证、清关、仓储与运输全程跟进。',
              },
              {
                icon: '',
                title: '采购代理',
                description: '按需找厂、验货、议价与跟单。',
              },
            ],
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
                label: { type: 'string', title: '说明', defaultValue: '' },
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
            defaultValue: '新闻动态',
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
            defaultValue: '开始合作',
            span: 24,
          },
          description: {
            type: 'string',
            title: '描述',
            inputType: 'textarea',
            defaultValue: '告诉我们你的需求，我们会尽快回复。',
            span: 24,
          },
          buttonText: {
            type: 'string',
            title: '按钮文字',
            defaultValue: '获取报价',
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
        defaultValue: 'Your Tagline',
      },
      address: {
        type: 'string',
        title: '地址',
        description: '支持换行（输入 \\n 或多行文本）',
        inputType: 'textarea',
        defaultValue: '',
        span: 24,
      },
      copyright: {
        type: 'string',
        title: '版权信息',
        defaultValue: '© 2026 Your Company. All Rights Reserved.',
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
