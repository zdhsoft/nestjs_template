<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo_text.svg" width="320" alt="Nest Logo" /></a>
</p>

# nestjs_template

- 作者：zdhsoft
- 版本：1.2.0（NestJS 12 / TypeScript 6）
- 说明：基于 NestJS 的后端工程模板。开箱即带多环境配置、日志、session、统一返回、异常处理、登录守卫与 Swagger。

---

## 1. 环境要求

| 依赖 | 要求 |
| --- | --- |
| Node.js | `package.json` 的 `engines` 要求 `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0` |
| 包管理器 | npm |
| 编译 | SWC（`nest-cli.json` 中 `builder: "swc"`，比 ts-loader 快一个量级） |
| 可选服务 | MySQL（TypeORM / session 落库）、Redis（session / 业务缓存） |

编辑器默认使用 VS Code / Cursor，仓库已内置 `.vscode/launch.json` 与 `.vscode/tasks.json`。推荐安装插件：**ESLint**、**Prettier - Code formatter**。

## 2. 快速开始

```bash
# 安装依赖
npm install

# 开发（watch，改动自动重编译重启）
npm run start:dev

# 编译后以测试环境运行
npm run build
node dist/main --env test
```

启动后可访问：

- **业务接口**：`http://localhost:<port>/`
  - `GET /notauth` → 免登录、免统一返回包装，直接返回 `Hello World!`
  - `GET /test` → 需要登录（未登录时抛出「您还没有登录!」）
- **接口文档**：`http://localhost:<port>/apidoc`（**仅开发环境**注册，`production` / `simple` 不注册）
- **静态资源**：`public/` 目录映射到站点根路径，例如 `public/scripts/lr.js` → `/scripts/lr.js`
- **视图模板**：`view/` 目录 + EJS 引擎（该目录默认不存在，用到时自建）

## 3. npm scripts

| 命令 | 作用 |
| --- | --- |
| `npm run prebuild` | `rimraf dist`，清空编译产物 |
| `npm run build` | `nest build`，SWC 编译到 `dist` |
| `npm run start` | `nest start`，编译后运行一次 |
| `npm run start:dev` | `nest start --watch` |
| `npm run start:debug` | lint → build → `nest start --debug --watch` |
| `npm run start:prod` | `node dist/main --env test` |
| `npm run lint` | ESLint 检查并自动修复 `src/**/*.ts` |
| `npm run format` | Prettier 格式化 `src` 与 `test` |
| `npm run test` | Jest 单元测试（详见第 8 节，当前无测试用例） |
| `npm run test:e2e` | e2e 测试，配置见 `test/jest-e2e.json` |
| `npm run test:cov` | 覆盖率，输出到 `coverage/` |

## 4. 目录结构

```
├── config/                      # 配置文件（按环境加载）
│   ├── env.default.yaml         # 公共默认配置，各环境共享
│   ├── env.local.yaml           # 本地调试
│   ├── env.test.yaml            # 测试
│   ├── env.simple.yaml          # 示例（被视作生产环境）
│   ├── env.production.yaml      # 生产
│   ├── log4js.js / log4js.yaml  # 日志配置（实际读取的是 .js）
│   └── final/                   # 运行时生成的最终配置（已 gitignore）
├── public/                      # 静态资源，映射到 /
├── src/
│   ├── main.ts                  # 入口：session、静态资源、全局管道/过滤器、Swagger
│   ├── app.module.ts            # 根模块：TypeORM、全局守卫/拦截器、Service
│   ├── env_utils.ts             # 环境枚举与环境判断（XEnvUtils）
│   ├── error/error_code.ts      # 业务错误码 EnumErrorCode
│   ├── init/
│   │   ├── init.ts              # 启动最早的初始化：日志 → 环境 → 配置 → master
│   │   ├── config_utils.ts      # 配置加载、session 构建、MySQL/Redis 选项构建
│   │   └── config_def.ts        # 配置结构类型定义
│   ├── common/
│   │   ├── decorator/           # NotAuth / NotCheck / Master / xmIsCharDight
│   │   ├── master/              # master 模块与动态加载器（*.master.ts）
│   │   ├── session/             # 自研 Redis session store
│   │   ├── auth.guard.ts        # 全局登录守卫
│   │   ├── request.interceptor.ts  # 全局拦截器（统一返回、耗时日志）
│   │   ├── http_filter.filter.ts   # 全局异常过滤器
│   │   ├── validation_pipe.ts   # 全局参数校验管道
│   │   ├── ret_utils.ts         # 统一返回结构 IHttpRet
│   │   ├── common_dto.ts        # 通用分页 DTO / 预置校验消息
│   │   ├── typeorm_utils.ts     # XTypeormUtils：查询与事务封装
│   │   └── log4js.ts            # 日志初始化，接管 console
│   └── service/redis.service.ts # XRedisService：ioredis 封装
├── test/                        # e2e 测试
├── eslint.config.mjs            # ESLint flat config（旧的 .eslintrc.js 已废弃）
├── .prettierrc                  # tabWidth 4 / 单引号 / printWidth 120 / CRLF
├── nest-cli.json                # SWC 编译配置
└── tsconfig*.json
```

## 5. 配置系统

### 5.1 加载顺序与优先级

配置文件为 YAML 格式，文件名必须为 `env.<环境名>.yaml`，放在**工作目录**的 `config/` 下（按 `process.cwd()` 解析，因此必须在项目根目录启动）。

1. 先加载 `config/env.default.yaml`（各环境公共配置）
2. 再加载 `config/env.<envid>.yaml`，**同名键覆盖** default 的值
3. 合并结果写入全局配置，并输出两份最终配置到 `config/final/`：
   - `finalConfig.<envid>.json`
   - `finalConfig.<envid>.yaml`

代码中一律通过 `XConfigUtils.getConfig()` / `XConfigUtils.getConfigByName(name)` 取配置，返回的都是**深拷贝**，修改它不影响全局配置。

### 5.2 运行环境（envid）

内置环境定义在 `src/env_utils.ts` 的 `EnumRuntimeEnv`：

```typescript
export enum EnumRuntimeEnv {
    default = 'default',
    test = 'test',
    local = 'local',
    production = 'production',
    simple = 'simple',
}
```

- 默认环境是 `local`。
- 启动参数是 **`--env <envid>`**，也支持 `--env=<envid>`：

  ```bash
  node dist/main --env test
  node dist/main --env=production
  ```

- 传入的 envid 必须是 `EnumRuntimeEnv` 中的合法值，**非法值会静默回退到 `local`**。
- `production_env_list` 中的环境被视为生产环境（`XEnvUtils.isDev === false`），当前为 `production` 与 `simple`；生产环境不注册 Swagger。

### 5.3 新增一个环境

1. 在 `EnumRuntimeEnv` 增加枚举（**名称与值必须相同**），例如 `staging = 'staging'`。
2. 复制 `config/env.default.yaml` 为 `config/env.staging.yaml` 并按需修改。
3. 若该环境属于生产环境，把 `EnumRuntimeEnv.staging` 加入 `production_env_list`。
4. 启动时带上 `--env staging`。

### 5.4 配置项速查

| 配置段 | 用途 |
| --- | --- |
| `port` | 服务侦听端口，代码缺省 `3000`，实际各 env 文件为 `4000`（生产 `3998`） |
| `path.runtime` | 运行时数据目录，默认 `runtime`，通过 `XConfigUtils.getRuntimePath()` 获取 |
| `mysql` | TypeORM 数据源。缺省时 `buildMySQLOption()` 返回 `undefined`，会导致 `forRoot` 失败，**必填** |
| `session` | session 存储配置，见 5.5 |
| `redis` | `XRedisService` 使用的 Redis。`enabled` 默认 `true`；`url` 与 `cfg` 二选一，`url` 优先 |

### 5.5 Session 存储

由 `XConfigUtils.buildSessionOptions()` 按 `session.type` 构建，支持四种：

| type | 说明 |
| --- | --- |
| `memory` | 走 express-session 默认内存存储，仅适合本地 |
| `file` | `session-file-store`，配置见 `fileStoreOptions`（`path`、`ttl`）。实际使用中偶发异常，慎用于生产 |
| `mysql` | `express-mysql-session`，配置见 `mysqlStoreOptions`；表名与字段名可自定义，默认表 `sessions` |
| `redis` | 自研 `XRedisStore`（`src/common/session/xredis_store.ts`），配置见 `redisOptions.store`（`prefix`、`ttl` 等）与 `redisOptions.redis` |

```yaml
session:
  type: redis
  options:               # 原样透传给 express-session
    secret: your_secret
    name: your_cookie_name
    rolling: true
    resave: false
    saveUninitialized: false
  redisOptions:
    store:
      prefix: 'session:test:'
      ttl: 7200
    redis:
      url:                 # 优先；形如 redis://:pass@127.0.0.1:6380/4
      cfg:                 # url 为空时生效
        host: 127.0.0.1
        port: 6379
        database: 0
        username:          # 需要 Redis >= 6
        password:
```

## 6. 内置能力

### 6.1 启动流程

`src/main.ts` **第一行**必须是 `import './init/init';`，它按序完成：

1. 初始化 log4js（读取 `config/log4js.js`），并接管 `console.*`
2. 解析启动参数、确定运行环境（`initEnv()`）
3. 加载并合并 YAML 配置，输出 `config/final/*`
4. 动态加载 `src/common/master/*.master.js`，执行 `initMaster()` 初始化各 master 模块（失败直接 `process.exit`）

之后才创建 Nest 应用：挂 session → 静态资源 → 视图引擎 → 全局管道/过滤器 →（开发环境）Swagger → 监听端口。

### 6.2 日志（log4js）

`src/common/log4js.ts` 基于 log4js 封装，输出四路：

| appender | 文件 | 内容 |
| --- | --- | --- |
| `log` | `logs/log.log` | 全部普通日志 |
| `err` | `logs/err.log` | error / warn / fatal |
| `msg` | `logs/msg.log` | `msg()` 专用（报文） |
| `console` | stdout | 带颜色 |

业务代码统一用：

```typescript
import { getLogger } from 'xmcommon';
const log = getLogger(__filename);
log.info('...');
```

`XNestLogger` 让 Nest 框架自身的日志也走这套体系。

### 6.3 统一返回结构

拦截器 `XRequestInterceptor` 会把 controller 返回值转为统一结构，要求 **controller 返回 `XCommonRet`**：

```json
{ "ret": 0, "msg": "ok", "data": {} }
```

- `ret === 0` 表示成功，其它值见 `src/error/error_code.ts` 的 `EnumErrorCode`。
- POST 默认的 `201` 会被改写为 `200`。
- 每个请求打印 `[seq]==> METHOD url` 与带耗时的 `<==` 日志。
- 若返回值不是 `XCommonRet`，会记录错误日志并原样返回。

不需要包装的接口加 `@NotCheck()`。

### 6.4 异常处理

`XHttpFilterFilter` 捕获所有 `Error`，统一输出：

```json
{ "ret": 1, "msg": "...", "statusCode": 200, "url": "/xxx" }
```

HTTP 状态码恒为 `200`，错误信息通过 `ret` 表达。业务中抛出 `XAPIException(code, msg)` 即可携带自定义错误码。

### 6.5 登录守卫

`XAuthGuard` 以 `APP_GUARD` 全局注册，默认**所有接口都要求登录**（判断 `req.session.isLogin === true`）。放行方式：

```typescript
@Get('notauth')
@NotAuth()          // 免登录
@NotCheck()         // 同时跳过统一返回包装
getHello(): string {
    return 'Hello World!';
}
```

session 数据结构见 `src/common/constant.ts` 的 `ISession`（含 `isLogin`、`user`、`error`）。

### 6.6 参数校验

`XValidationPipe` 基于 class-validator / class-transformer，全局注册。校验失败抛出 `EnumErrorCode.QUERY_PARAM_INVALID_FAIL`。通用 DTO 与预置校验消息在 `src/common/common_dto.ts`（`XPageDTO`、`XPageOrderDTO`、`XPageInfo`、`ValidMsg`）。

### 6.7 Master 模块机制

用于「启动期单例 + 有序初始化」的模块，适合数据库连接、缓存预热这类必须早于业务逻辑执行的工作。

```typescript
import { Master } from '../decorator/master.decorator';

@Master('模块名' /*, 可选初始化参数 */)
export class XXXXMaster {
    public init() {
        /* 返回 XCommonRet */
    }
}
```

- `@Master` 通过 Proxy 实现单例：任何 `new` 得到的都是同一实例。
- 文件名必须为 `*.master.ts`，放在 `src/common/master/` 下；`allmaster.ts` 会同步扫描同目录并 `require` 所有匹配文件。
- **顺序很重要**：`allmaster.ts` 必须保持同步 `require`，改成异步 `import()` 会让 master 注册晚于 `app.module` 的模块图构建。
- 另有 `@MasterAfter` / `initMasterAfter()` 用于 app 初始化之后再执行的模块，**目前尚未接入启动流程**。

### 6.8 TypeORM 与 Redis 封装

- `XTypeormUtils`：`builder()`、`transaction()`、`like()` / `like_begin()` / `like_end()`、`in()`、`scope()` / `scopeDate()`、`cleanNull()`、`bigInt()`、`fieldRename()` 等。事务会自动提交/回滚并返回 `XCommonRet`。
- `XRedisService`：`get` / `set`（支持 TTL），是否启用由 `config.redis.enabled` 决定；未启用时打印错误日志并返回 `undefined`。
- 查询别名使用 `EnumDBAlias`（`a` 到 `z`，共 26 个）。

### 6.9 Swagger

仅 `XEnvUtils.isDev === true` 时注册，路径 `/apidoc`。文档标题等配置目前写在 `src/main.ts` 中（`Cats example` 为示例值），可按需修改。生产环境不暴露。

## 7. 开发规范

### 7.1 命名约定（由 ESLint 强制）

| 种类 | 规则 | 示例 |
| --- | --- | --- |
| class | `^X[A-Z]` | `XAppModule`、`XRedisService` |
| interface | `^I[A-Za-z0-9_]` | `ISession`、`ILRConfig` |
| enum | `^Enum[A-Za-z0-9_]` | `EnumErrorCode` |
| type alias | `^T[A-Za-z0-9_]` | `TMasterDecorator` |
| 方法参数 | `^param[A-Za-z0-9_]` | `paramPageNo` |
| 变量 / 属性 | camelCase | `m_RedisClient` |

### 7.2 代码风格

- Prettier：`tabWidth 4`、单引号、`trailingComma: all`、`printWidth 120`、**行尾 CRLF**
- `tsconfig.json` 也设置了 `newLine: "crlf"`，macOS / Linux 下提交前留意行尾差异
- ESLint 使用 flat config `eslint.config.mjs`，类型规则基于 `typescript-eslint`
- **禁止 `any`**：项目已全量消除 `any`，新代码请用 `unknown` 配合类型收窄

### 7.3 TypeScript 关键配置

- `target` / `lib`：ES2021；`module`：CommonJS，产物以 CJS 运行
- `moduleResolution`: `bundler`（TS6 起 `node` / `node10` 废弃，TS7 将移除）
- `rootDir`: `./src`（TS6 起不再自动推断，配置了 `outDir` 就必须显式声明）
- `strict: true`，但 `strictPropertyInitialization: false`（便于 DTO / 实体声明）
- `incremental: true`：会生成 `tsconfig.tsbuildinfo`（**未在 `.gitignore` 中，勿误提交**）

## 8. 调试与测试

### 8.1 VS Code / Cursor

`.vscode/launch.json` 提供两个配置，均以 `--env test` 启动：

- **编译并运行 - 本地测试**：先执行 `npmBuild` 任务（即 `npm run build`）再启动
- **直接运行，不编译 - 本地测试**：直接启动已有的 `dist/main.js`

> 注意：两份配置里的 `program` 写的是 `${workspaceFolder}\dist\main.js`（Windows 风格反斜杠）。在 macOS / Linux 下若 F5 无法启动，请改为 `${workspaceFolder}/dist/main.js`。

### 8.2 命令行

```bash
node dist/main --env local     # 本地
node dist/main --env test      # 测试
npm run start:dev              # watch 模式
```

### 8.3 测试

```bash
npm run test          # 单元测试（testRegex: .*\.spec\.ts$，rootDir: src）
npm run test:cov      # 覆盖率
npm run test:e2e      # e2e，配置 test/jest-e2e.json
```

## 9. 已知问题

- **`npm run test` 会以 code 1 退出**：`src` 下没有任何 `*.spec.ts`，Jest 报 `No tests found`。可加 `--passWithNoTests` 或补测试。
- **`test/app.e2e-spec.ts` 已过期**：它导入的 `AppModule` 已改名为 `XAppModule`，且断言 `GET /` 返回 `Hello World!`，与实际路由（`/notauth`、`/test`）和登录守卫都不匹配，需要重写。
- **`initMasterAfter()` 未被调用**：`@MasterAfter` 修饰的模块目前不会初始化。
- `src/common/decorator/xm_is_ascii.ts` 的文件名与实际导出（`xmIsCharDight`，校验「数字 + 大小写字母」）不一致；其正则 `^[A-Za-z0-9]+$` 也不是严格意义的 ASCII 校验。
- `tsconfig.tsbuildinfo` 未加入 `.gitignore`；`package-lock.json` 被 `.gitignore` 忽略（依赖版本仅靠 `package.json` 的版本范围约束，无法完全复现安装结果）。
- `config/env.*.yaml` 中的数据库密码、session `secret` 均为示例值，部署前必须替换，且不应提交真实凭据。
