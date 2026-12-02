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
        defaultValue: { 'zh-CN': '管理系统', 'en-US': 'Management System' },
      },
      defaultPage: {
        type: 'string',
        title: '默认页面',
        description: '登录后默认跳转的页面路径',
        defaultValue: '/admin',
      },
      defaultLanguage: {
        type: 'string',
        title: '默认语言',
        enumType: ['zh-CN', 'en-US'],
        defaultValue: 'zh-CN',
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
        defaultValue: '#ff6b3d',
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
            defaultValue: 'Website Template',
          },
          title: {
            type: 'string',
            title: '主标题',
            defaultValue: 'Build a modern company website in days',
            span: 24,
          },
          subtitle: {
            type: 'string',
            title: '副标题',
            inputType: 'textarea',
            defaultValue:
              'A full-stack starter with a configurable portal, a content admin and lead capture built in.',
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
            defaultValue: 'Contact us',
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
            defaultValue: 'Read our posts',
          },
          secondaryHref: {
            type: 'string',
            title: '次按钮链接',
            defaultValue: '/posts',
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
            defaultValue: 'What we offer',
          },
          subtitle: {
            type: 'string',
            title: '区块副标题',
            defaultValue: 'Everything you need to launch and grow.',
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
                title: 'Configurable portal',
                description:
                  'Edit navigation, home sections, SEO and footer from the admin without touching code.',
              },
              {
                icon: '',
                title: 'Content management',
                description:
                  'Publish posts with a rich text editor, cover images and scheduled dates.',
              },
              {
                icon: '',
                title: 'Lead capture',
                description:
                  'Contact submissions are stored, rate limited and forwarded by email.',
              },
            ],
          },
        },
      },
      stats: {
        type: 'object',
        title: '数据亮点',
        properties: {
          enabled: { type: 'boolean', title: '启用', defaultValue: true },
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
            defaultValue: [
              { value: '10+', label: 'Years of experience' },
              { value: '500+', label: 'Clients served' },
              { value: '30', label: 'Countries' },
              { value: '99%', label: 'Satisfaction' },
            ],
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
            defaultValue: 'Latest posts',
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
            defaultValue: "Let's build something together",
            span: 24,
          },
          description: {
            type: 'string',
            title: '描述',
            inputType: 'textarea',
            defaultValue:
              'Tell us about your project and we will get back to you within one business day.',
            span: 24,
          },
          buttonText: {
            type: 'string',
            title: '按钮文字',
            defaultValue: 'Contact us',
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
        defaultValue: { 'zh-CN': '网站', 'en-US': 'Website' },
      },
      defaultDescription: {
        type: 'string',
        title: '默认描述',
        description: 'meta description / OpenGraph description',
        inputType: 'i18n',
        defaultValue: {
          'zh-CN': '网站描述',
          'en-US': 'Website description',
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
