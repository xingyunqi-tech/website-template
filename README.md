# Website Template

门户网站 + 内容管理后台的全栈项目模板。

## 技术栈

| 层级     | 技术                                                                 |
| -------- | -------------------------------------------------------------------- |
| 框架     | [Next.js 16](https://nextjs.org) (App Router + Turbopack)            |
| API      | [tRPC](https://trpc.io) — 端到端类型安全                             |
| ORM      | [Drizzle ORM](https://orm.drizzle.team)                              |
| 数据库   | [PostgreSQL 18](https://www.postgresql.org/)                         |
| 认证     | [Better Auth](https://www.better-auth.com/)（邮箱验证码 / 邮箱密码） |
| CSS      | SCSS Modules + [Ant Design](https://ant.design/)（后台）             |
| 校验     | [Zod](https://zod.dev/)                                              |
| 文件存储 | 本地 / 阿里云 OSS / AWS S3                                           |

## 工程化

| 工具                                       | 用途                                 |
| ------------------------------------------ | ------------------------------------ |
| [Biome](https://biomejs.dev/)              | 代码格式化与 Lint                    |
| [Vitest](https://vitest.dev/)              | 单元测试                             |
| [Playwright](https://playwright.dev/)      | E2E 测试                             |
| [Husky](https://typicode.github.io/husky/) | Git hooks（pre-commit / commit-msg） |
| [Commitlint](https://commitlint.js.org/)   | 提交信息规范 (`type: subject`)       |
| [cspell](https://cspell.org/)              | 拼写检查                             |

## 项目结构

```
src/
├── app/                    # Next.js App Router 路由
│   ├── (portal)/           # 门户网站页面
│   ├── admin/              # 管理后台页面
│   ├── api/                # API 路由（tRPC、Better Auth、文件上传）
│   └── signin/             # 登录页
├── components/             # 通用组件
├── constants/              # 前端配置 schema 等常量
├── context/                # React Context
├── hooks/                  # 自定义 React hooks
├── lib/                    # 客户端/通用工具（tRPC 客户端、auth-client 等）
├── server/
│   ├── api/routers/        # tRPC routers
│   ├── db/                 # Drizzle schema & 数据库连接
│   ├── better-auth/        # Better Auth 配置
│   └── services/           # 业务服务层
├── styles/                 # 全局样式
└── types/                  # 共享类型与枚举
```

## 功能模块

### 门户网站

| 页面     | 路径                                          |
| -------- | --------------------------------------------- |
| 首页     | `/`                                           |
| 文章列表 | `/posts`，按分类筛选 `/posts?category=<别名>` |
| 文章详情 | `/posts/<别名>`                               |
| 联系我们 | `/contact`                                    |
| 单页     | `/<别名>`，如关于我们、隐私政策               |

### 管理后台

| 模块     | 说明                                           |
| -------- | ---------------------------------------------- |
| 文章     | 文章的增删改查与发布，富文本支持上传图片与视频 |
| 文章分类 | 文章分类管理，门户文章列表按分类筛选           |
| 页面     | 单页的增删改查与发布，通过 `/<别名>` 访问      |
| 用户咨询 | 联系表单提交的线索，支持状态跟进与导出         |
| 审计日志 | 管理操作留痕、导出与定期清理                   |
| 门户设置 | 站点标题、SEO、页脚、社交链接等配置            |

## 自定义

- 表名前缀：`src/server/db/table-creator.ts`（默认 `app_`），同步修改 `drizzle.config.ts` 的 `tablesFilter`
- 门户默认配置：`src/constants/frontend-config.ts`
- 门户导航：`src/components/PortalNav`、`src/app/(portal)/_components/PortalHeader`
- 后台菜单：`src/app/admin/_components/AdminShell`
- 线索通知收件人：环境变量 `LEAD_NOTIFY_EMAIL`（未设置时发给 `ADMIN_EMAILS`）

## 快速开始

**环境要求：** Node.js ≥ 24、pnpm ≥ 10、Docker

```bash
# 1. 安装依赖
pnpm install

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，填入数据库连接和认证配置

# 3. 启动数据库（Docker；compose 文件要求 APP_IMAGE / NGINX_IMAGE，仅起 db 时填占位值即可）
APP_IMAGE=unused NGINX_IMAGE=unused docker compose -f deploy/docker-compose.yml --profile dev up -d db

# 4. 执行数据库迁移
pnpm db:migrate

# 5. 启动开发服务器
pnpm dev
```

访问 [http://localhost:3000](http://localhost:3000) 查看门户，[http://localhost:3000/admin](http://localhost:3000/admin) 进入管理后台。

## 环境变量

完整配置说明见 [.env.example](.env.example)，以下为必填项：

| 变量                 | 说明                         |
| -------------------- | ---------------------------- |
| `DATABASE_URL`       | PostgreSQL 连接字符串        |
| `BETTER_AUTH_SECRET` | JWT 签发密钥（生产环境必填） |
| `BETTER_AUTH_URL`    | 应用访问地址                 |
| `ADMIN_EMAILS`       | 管理员邮箱白名单（逗号分隔） |

### 客户端 IP

限流与审计依赖客户端 IP。应用须经受信代理（nginx / CDN）转发并设置 `TRUST_PROXY_HEADERS=true`（docker-compose 部署默认如此）；生产环境为 `false` 时启动报错，确需直连运行时设置 `ALLOW_UNTRUSTED_CLIENT_IP=true`，此时所有请求共用一个限流计数。

Nginx 容器前还有宿主机 nginx 或云负载均衡时，需设置 `TRUSTED_PROXY_CIDR`，否则所有访客会被识别为同一个 IP。

### 认证方式

通过 `AUTH_METHOD` 切换：

- `email-otp`（默认）— 邮箱验证码登录，需配置 SMTP
- `email-password` — 邮箱密码登录

### 文件存储

通过 `STORAGE_PROVIDER` 切换：

- `local`（默认）— 存储到 `public/uploads/`，仅适合单机开发
- `oss` — 阿里云 OSS，需配置 `OSS_*` 变量
- `s3` — AWS S3 或兼容服务（MinIO、Cloudflare R2 等），需配置 `S3_*` 变量

## 常用命令

| 命令                 | 说明                           |
| -------------------- | ------------------------------ |
| `pnpm dev`           | 启动开发服务器（Turbopack）    |
| `pnpm build`         | 生产构建                       |
| `pnpm start`         | 启动生产服务器                 |
| `pnpm lint`          | Biome lint 检查                |
| `pnpm lint:fix`      | Biome 自动修复                 |
| `pnpm type-check`    | TypeScript 类型检查            |
| `pnpm spell-check`   | 拼写检查                       |
| `pnpm test`          | 运行单元测试                   |
| `pnpm test:watch`    | 监听模式运行测试               |
| `pnpm test:coverage` | 测试覆盖率报告                 |
| `pnpm test:e2e`      | 运行 E2E 测试                  |
| `pnpm db:generate`   | 生成数据库迁移文件             |
| `pnpm db:migrate`    | 执行数据库迁移                 |
| `pnpm db:push`       | 推送 schema 到数据库（开发用） |
| `pnpm db:seed`       | 导入示例数据                   |
| `pnpm db:studio`     | 打开 Drizzle Studio            |
| `pnpm commit`        | 交互式规范提交（czg）          |

## 部署

部署相关文件（`Dockerfile`、compose、nginx 配置、`manage.sh`、`package.sh`）统一放在 `deploy/` 目录，构建上下文为仓库根目录。

```bash
# 构建应用镜像与 nginx 镜像（nginx 镜像内含 Next.js 静态资源，不能直接用官方 nginx:alpine）
docker build -f deploy/Dockerfile --target runner -t website-app .
docker build -f deploy/Dockerfile --target nginx -t website-nginx .

# 启动服务
APP_IMAGE=website-app NGINX_IMAGE=website-nginx docker compose -f deploy/docker-compose.yml up -d
```

在 `deploy/` 目录下执行 `docker compose up -d --build` 会自动加载 `docker-compose.override.yml`，构建并使用 `website-app:local` / `website-nginx:local`。

生产环境默认监听 `HOST_PORT`（默认 80），通过 Nginx 反向代理到应用容器。线上部署走 GitHub Actions（`Build and Deploy`，仅允许默认分支且 Check Quality 通过的提交）。

数据库迁移在容器启动时自动执行（`node migrate.mjs`，由 `scripts/migrate.ts` 打包），无需单独操作；本地开发用 `pnpm db:migrate`（同一脚本）。迁移使用 drizzle 官方迁移器，并以 advisory lock 保证多副本启动时串行执行。迁移需保持向后兼容（先加后删），因为回滚只回退镜像、不回退表结构。
