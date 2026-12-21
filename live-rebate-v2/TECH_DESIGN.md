# 抖音返利微信小程序与管理后台前后端技术方案（TECH_DESIGN）

| 项目 | 说明 |
|---|---|
| 文档版本 | v2.3（与 PRD 100% 对齐 · 含芝麻/呆萌 App 账号双向打通设计） |
| 更新日期 | 2026-12-21 |
| 适用对象 | 微信小程序前端、管理后台前端、服务端研发、测试与运维 |
| 配套材料 | [需求文档（PRD.md）](PRD.md) · [功能列表（FEATURES.md）](FEATURES.md) · [测试用例（TEST_CASES.md）](TEST_CASES.md) · [UI 交付清单（ui/HANDOFF.md）](ui/HANDOFF.md) |

> **阅读说明**：本文档面向未接触过历史版本的研发与测试团队，完整定义系统架构、微信小程序端与管理后台前端实现方案、MySQL 库表模型、三层分佣与资金账本事务、滑动窗健康分风控、第三方接口对接及核心 API 契约。所有金额后端统一按**分（`BIGINT`）**存储与运算，所有时间口径统一为**北京时间（UTC+8）**，数据模型预留 `platform = 'douyin'` 字段便于后续扩展多平台。

---

## 一、系统总体架构与技术选型

### 1.1 逻辑架构与核心链路

```mermaid
flowchart LR
    MP["微信小程序端<br/>查券/邀请/订单/提现"] --> GW["API 网关<br/>JWT 鉴权 · 限流 · 防重放"]
    ADM["管理后台端<br/>13 页自适应中后台"] --> GW

    subgraph SVC["返利核心服务（模块化单体 · 领域清晰拆分）"]
      U["用户与邀请域<br/>手机号注册 · App 双向打通 · 双黑名单"]
      Q["查券与模板域<br/>抖音双库并发 · 11 套回复"]
      O["订单与计费域<br/>同步/认领 · 锁单分佣 · 结算"]
      W["账本与提现域<br/>钱包/流水 · 扣回抵扣 · 打款"]
      R["风控与配置域<br/>健康分滑动窗 · 版本化配置"]
    end

    GW --> U
    GW --> Q
    GW --> O
    GW --> W
    GW --> R

    SVC --> DB[("MySQL 8.0<br/>核心交易与资金账本")]
    SVC --> RDS[("Redis 7<br/>锁 · 幂等 · 热点配置 · 限次")]
    JOB["定时调度 / 异步队列<br/>增量同步 · 到期结算 · 打款轮询 · 账号补偿"] --> SVC

    U --> APPUC["芝麻/呆萌 App 统一用户中心<br/>手机号查重 · 上级继承 · 双向回写"]
    Q --> DY["抖音精选联盟 API<br/>高佣库/普通库 · 订单拉取"]
    O --> DY
    W --> ALI["支付宝单笔转账 API<br/>打款 · 查单补偿"]
    U --> WX["微信开放平台<br/>登录 · 5:4 分享 · 订阅消息"]
    O --> WX
```

### 1.2 推荐技术栈与选型权衡

| 分层 | 推荐选型 | 关键考量 |
|---|---|---|
| **微信小程序端** | `uni-app（Vue 3 + Pinia）` 或 微信原生小程序 | 首版仅跑微信小程序，如已有原生宿主直接建独立分包 `subpkg-rebate/`；若未来计划复用到多端优先 `uni-app`。 |
| **管理后台前端** | `Vue 3 + TypeScript + Vite + Element Plus`（或 React + Ant Design） | 表格固定头/列、右侧抽屉、分页与筛选表单开箱即用，与原型交互结构 1:1 映射，开发效率最高。 |
| **后端服务** | 模块化单体（Java Spring Boot 3 / Go / Node.js NestJS 均可） | 订单锁单、上下级同步结算、扣回抵扣、提现冻结均为强一致资金事务，模块化单体可直接在单库事务内保证 ACID，避免分布式事务复杂度。 |
| **核心存储** | MySQL 8.0（InnoDB，严格 `utf8mb4`）+ Redis 7 | 资金与账本强制 InnoDB 行锁 + 唯一幂等约束；Redis 承接分布式锁、热点配置缓存、认领日限次与滑动窗计数。 |
| **任务调度** | XXL-JOB / 分布式 Cron + 轻量异步队列 | 负责抖音订单分钟级增量同步、收货到期自动结算、支付宝打款超时查单补偿、每日统计快照汇总。 |

### 1.3 架构工程红线（上线前 P0 铁律）

1. **金额零浮点误差**：全链路后端库表与计算统一使用 `BIGINT` 存储「分」（1 元 = 100 分），比例使用「万分比整数 `bp`」（如 `95.6%` 存 `9560`，`1000%` 存 `100000`），向下取整公式严格为 `floor(comm_cents * ratio_bp / 10000)`，严禁使用 `FLOAT/DOUBLE`。
2. **账目精确守恒**：任意归属订单均须满足 `self_rebate_cents + friend_rebate_cents + platform_net_cents === total_commission_cents`（新客超 100% 补贴档时 `platform_net_cents < 0`，表示平台补贴）。
3. **钱包余额唯一真相**：任何余额、审核中、待抵扣变更必须通过 `t_wallet_account` 事务更新并同步插入 `t_wallet_ledger` 只增不改流水，禁止任何绕过流水的手工改余额操作。
4. **严格幂等防重**：联盟订单同步、售后维权/违规扣回、自动结算、提现申请、支付宝打款、满额奖励发放全部要求数据库唯一索引级幂等键。
5. **配置版本化不回溯**：所有分佣、等待天数、风控、奖励、回复模板配置保存时写入新版本 `config_version`，新单/新提现落库即拍快照，绝不回溯修改历史单。

---

## 二、微信小程序端前端技术方案

### 2.1 分包目录与页面路由规划

不新增底部 Tab，作为独立业务分包嵌入宿主小程序，降低主包体积并支持路由直达：

```text
subpkg-rebate/
├── pages/
│   ├── home/index               # 返利首页（聊天式查券 + 订单号认领 + 同步条 + 剪贴板浮卡）
│   ├── invite/index             # 邀请好友（顶图 + 双券 + 轮播 + 01-03 流程 + 收益 + 好友明细）
│   ├── friend-orders/index      # 单个好友专属订单页（接收 friendUserId）
│   ├── orders/index             # 我的订单（搜索 + 来源筛选 + 隐私保护开关 + 4 态 Tab + 详情抽屉）
│   ├── history/index            # 查询记录（近 30 天问答流 + 搜索）
│   ├── withdraw/index           # 提现页（暗金余额卡 + 提现表单 + 可开关满额奖励 + 账户流水）
│   └── alipay-bind/index        # 收款账户设置（绑定 / 修改支付宝）
├── components/
│   ├── NavSafeHeader            # 胶囊安全区自适应顶栏
│   ├── GoodsRebateCard          # 抖音单品卡 / 高低佣双链路切换卡 / 推荐列表卡
│   ├── ReplyBubbleCard          # 喵酱自动回复卡（统一无描边纯白卡片 + 联系客服入口）
│   ├── OrderDetailSheet         # 订单与结算明细半屏抽屉
│   └── WithdrawConfirmModal     # 提现确认与满额奖励档位弹窗
└── styles/tokens.scss           # 全局设计 Token（与高保真原型 100% 对齐）
```

### 2.2 视觉 1:1 还原与像素换算规范

1. **尺寸基准**：高保真原型严格基于 `375×812` 设计，小程序内所有像素值直接按 **`1px = 2rpx`** 换算（如 `padding: 14px` → `28rpx`，`font-size: 13px` → `26rpx`）。
2. **全局视觉 Token**（直接复用自 `ui/index.html`）：
   - 主品牌红：`#E23D59`（渐变按钮 `#EB4966 → #DB3250`）；页面暖灰底：`#F7F6F7`；卡片表面：`#FFFFFF`（首页对话气泡与卡片无描边）。
   - 金额配色规范：**全站所有入账 / 增加 / 预计返利 / 好友贡献金额统一使用品牌主红 `#E23D59`**（不再使用绿色）；支出/扣回使用深灰或提示色。
   - 订单状态暖色系：`已结算` 主红 `#E23D59`、`已付款` 暖橙 `#E86A17`、`已收货` 琥珀黄 `#D48B0B`、`已失效` 中性灰 `#7C757A`。
3. **切图资产管理**：将 `ui/assets/` 下的正式视觉图上传对象存储 CDN（启用 WebP 压缩与长缓存）：
   - 邀请页头图：`invite-hero-final.jpg`（顶部预留安全区叠加返回键与胶囊）
   - 微信 5:4 分享图：`wx-share-card-final.jpg`（严格 5:4 比例，传入 `onShareAppMessage.imageUrl`）
   - 提现满额横幅：`withdraw-reward-banner.jpg`（4:1 原图承载，文案与档位点击后拉取后台配置展示）
   - 抖音图标与喵酱 IP：`logo-douyin.png`、`miaoj/01..10.png`
4. **真机安全区与键盘适配**：
   - 顶部高度动态计算：`const rect = wx.getMenuButtonBoundingClientRect(); navHeight = rect.bottom + 8;`；
   - 底部粘贴区预留 `padding-bottom: calc(16rpx + env(safe-area-inset-bottom))`；
   - 首页聊天流容器使用 `flex: 1; height: 0;` 配合 `<scroll-view scroll-y scroll-into-view>`，监听 `wx.onKeyboardHeightChange` 在弹键盘时平滑顶起底部大粘贴卡并滚动到最新消息。

### 2.3 核心页面前端交互实现要点

| 模块 | 前端技术实现关键点 |
|---|---|
| **首页查券与认领路由** | 点击「一键搜索」时：先校验纯数字 18--20 位正则 `/^\d{18,20}$/` → 命中则走订单认领接口；否则直接提交原文给后端（由后端拆解多条抖音口令/链接或匹配推荐关键词），前端按返回结构化消息数组渲染，**查询成功类统一「商品卡片置顶、回复卡片在下」**。 |
| **高低佣双库切换卡** | 后端返回 `options: [highOption, normalOption]` 时默认 `selectedIndex = 0`（高佣）；点击切换仅切本地选中态，下方「复制口令」调用 `wx.setClipboardData`、「立即下单」同步复制口令并按小程序/抖音唤起策略引导打开抖音。 |
| **顶部单条同步提示条** | 每次 `onShow` 拉取 `GET /api/mp/orders/sync-badge`，仅当 `unreadCount > 0` 时渲染单条暖金条；点击条本体、关闭 `×` 或进入「我的订单」立即调用 `POST /api/mp/orders/sync-read` 推进服务端游标并本地隐藏。 |
| **剪贴板自动识别浮卡** | `onShow` 检查微信隐私授权后调用 `wx.getClipboardData`；提取疑似抖音口令并计算哈希 `clipHash`，若与本地 Storage 中 `ignoredClipHash` 不同且未查询过，则调用轻量预解析接口弹出浮卡；点 `×` 记录 `ignoredClipHash` 不再重弹。 |
| **清空记录双端同步** | 二次确认后调用 `POST /api/mp/chat/clear`，同时清空本地 Pinia 中首页聊天流与查询记录列表；切回首页进入空态（左「新手教程」、右「查一个试试」）。 |
| **登录注册与邀请永久绑定** | 「立即邀请」使用 `<button open-type="share">`，`onShareAppMessage` 返回 `path: '/subpkg-rebate/pages/home/index?inviterCode=' + user.inviteCode` 与 5:4 分享图；被邀用户在 `App.onLaunch` / 页面 `onLoad` 缓存 `inviterCode`。进入小程序先调 `POST /api/mp/auth/login` 静默换态，若返回 `needPhoneRegister: true` 则引导通过 `<button open-type="getPhoneNumber">` 微信一键授权手机号，将 `jsCode + phoneCode + inviterCode` 一并提交 `POST /api/mp/auth/register` 完成芝麻/呆萌老客查重、上级仲裁与永久锁定。 |
| **隐私保护开关** | 「我的订单」切换开关调用 `PATCH /api/mp/user/privacy`；**脱敏由后端直接完成**，前端仅根据返回 `privacyMasked: true` 渲染隐私锁占位与「好友已开启隐私保护 · 商品信息已隐藏」。 |
| **提现动态配置与防重** | 进入提现页并行拉取钱包资产与提现配置；`feeRate === 0` 时隐藏手续费 DOM、`rewardEnabled === false` 时整块隐藏奖励横幅与弹窗奖励提示；提现按钮加防抖与前端生成 `clientRequestId` 幂等提交。 |
| **订阅消息授权** | 仅在用户点击触发（查券 / 认领 / 查看订单 / 提现提交）时调用 `wx.requestSubscribeMessage` 申请 4 类模板（支付成功 / 订单等待 / 订单取消 / 订单结算），并将用户同意的模板列表回传后端累加可发次数。 |
| **面向用户零内部术语** | 小程序端禁止出现「后台配置」「权限黑名单」「风控」「推广位」「抖音联盟回传」等词；权限黑名单用户触发查券/提现时，前端按后端返回的温和提示文案直接 Toast/弹窗提示并附「联系客服」。 |

---

## 三、管理后台前端技术方案

### 3.1 应用框架与路由配置

- **目录与菜单驱动**：左侧首版 13 页与预留 3 页（`clawback`、`recon`、`cfg-sim`）通过统一 `ROUTE_META` 与 `HIDDEN_PAGES` 集合管理，二期放出时仅改配置开关无需改动页面代码。
- **视觉体系**：复刻返现后台企业中后台风格 -- 深蓝固定侧栏（`#172435`、主蓝 `#1765e8`、浅灰画布 `#f3f5f8`）、白底面包屑顶栏、独立可折叠筛选面板（支持「收起筛选 / 展开筛选」）、带 Tab 与统计汇总的列表卡片、底部固定分页栏与统一右侧详情抽屉。

### 3.2 定高视口「固定上方、下方与右侧操作栏」实现

针对「订单明细」「用户管理」「提现审核与打款」「资金流水」4 个列表页，采用定高弹性视口模式，彻底消除整页长滚动导致的表头/翻页丢失问题：

```scss
/* 列表页外层容器锁定视口高度 */
.admin-list-shell {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.admin-list-shell .topbar,
.admin-list-shell .page-head,
.admin-list-shell .filter-panel,
.admin-list-shell .list-tabline,
.admin-list-shell .admin-pager {
  flex-shrink: 0; /* 上方与下方全部固定 */
}
.admin-list-shell .list-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.admin-list-shell .table-viewport {
  flex: 1;
  min-height: 0;
  overflow: auto; /* 仅中间表格区双向独立滚动 */
}
```

- **Element Plus 实现**：`<el-table height="100%" :data="rows">` 自动吸顶表头；右侧操作列加 `<el-table-column fixed="right" width="132" align="center" label="操作">`，底部分页 `<el-pagination>` 置于 `.list-panel` 底部 `flex-shrink: 0` 槽位。
- **Ant Design 实现**：`<Table sticky scroll={{ x: 'max-content', y: tableHeight }} pagination={false} />`，操作列设 `fixed: 'right'`，配合独立 `<Pagination>` 吸底固定。
- **翻页联动规则**：切换任意筛选条件、日期、Tab 或搜索关键词时，自动重置 `page = 1`；点击翻页或切换每页条数后将 `.table-viewport` 的 `scrollTop` 复位到 `0`。

### 3.3 三档响应式自适应方案

| 视口断点 | 侧边栏形态 | 筛选栏与表格形态 | 抽屉与弹窗 |
|---|---|---|---|
| **宽屏 `> 1100px`** | `196px` 展开深蓝侧栏，顶栏汉堡按钮支持手动收起为 `58px` 图标栏 | 多列 Grid 筛选卡 + 宽表双轴滚动（固定表头与右侧操作列） | 订单详情 `760px`、用户全维抽屉 `1080px`（`max-width: 96vw`） |
| **平板 `761px--1100px`** | 自动收起为 `58px` 图标栏（悬浮提示名称，红点角标贴右上角） | 自动折行筛选卡 + 宽表横滑且固定右侧操作列 | 自适应 `96vw`，KPI 栅格自动降为 2--3 列 |
| **移动端 `<= 760px`** | `54px` 精简图标栏 + `46px` 单标题顶栏 | 2 列/1 列可折叠筛选卡 + **数据表格自动切换竖排卡片视图**（保留底部固定分页栏）；参数配置类带输入框的表格保留横滑容器防变形 | 抽屉占满 `100vw`，内部双栏信息自动堆叠为单列 |

### 3.4 全局统一抽屉与配置草稿状态管理

1. **统一右侧用户抽屉（`UserDetailDrawer`）**：
   - 全局单例挂在根布局，任意页面（用户管理、订单明细、订单详情、提现审核、资金流水）调用 `openUserDrawer({ userId, withdrawId, backOrderId })` 统一唤起。
   - 维护导航历史栈 `userStack[]`：点击邀请人或下级好友下钻时入栈，顶栏自动出现「← 返回上一用户」或「← 返回订单详情」。
   - 从提现审核进入时，最顶部固定槽位渲染「本次提现信息 + 驳回理由输入框 + 通过 / 驳回 / 关闭」三按钮；加/移出双黑名单使用独立次级弹窗（`z-index` 高于抽屉）操作，确认后局部刷新抽屉数据不关闭当前视图。
2. **订单详情抽屉（`OrderDetailDrawer`）**：
   - 重要操作置顶：最上方固定槽位展示订单状态、金额摘要与「结算控制（等待期 / 立即结算）」「查看下单用户」「关闭」按钮；主体滚动区展示头部摘要卡、5 列三层金额与占比条、归属/时间轴双栏与手动操作日志。
3. **参数配置共享草稿 Store**：
   - 6 个左侧参数子页共享同一 `useConfigDraftStore`，通过深比较计算 `isDirty` 控制左侧菜单琥珀色未保存提示点与底部「保存修改 / 放弃修改」状态；
   - 保存前做前端即时校验（等级单数连续性、佣金上限 > 0、定向返利 `自身% + 上级% <= 100%`、用户等级允许超 100% 标明平台补贴、风控健康分区间连续性），校验通过弹必填「修改原因」弹窗提交。

---

## 四、数据库核心表结构设计（MySQL 8.0）

> 所有表默认包含 `created_at DATETIME(3)`、`updated_at DATETIME(3)`，金额字段后缀 `_cents` 均为 `BIGINT NOT NULL DEFAULT 0`（单位：分），比例字段后缀 `_bp` 为 `INT`（万分比，如 `10% = 1000`）。

### 4.1 用户、邀请与资金账户域

#### 1. `t_user`（用户主表）
| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| `id` | `BIGINT` | 主键（业务展示为 `用户 ID`，如 `U10021` 或数字 ID） |
| `wx_openid` / `wx_unionid` | `VARCHAR(64)` | `UNIQUE(wx_openid)`，微信登录唯一标识 |
| `nickname` | `VARCHAR(64)` | 昵称 |
| `phone_enc` / `phone_mask` / `phone_hash` | `VARCHAR` | 手机号 AES 加密存储 + 脱敏展示 + `UNIQUE(phone_hash)` 精确检索与 App 账号查重主键 |
| `app_user_id` / `app_source` | `VARCHAR(64) / VARCHAR(16)` | `INDEX(app_user_id)`，绑定的统一账号主 ID 及来源（`ZHIMA` 芝麻知妈 / `DMJ` 呆萌价 / `MP_NEW` 小程序新建双向同步） |
| `invite_code` | `VARCHAR(16)` | `UNIQUE`，个人专属邀请码 |
| `inviter_id` | `BIGINT NULL` | 已注册激活本小程序的直属上级 `t_user.id`；若继承的 App 上级尚未注册本小程序则暂为 `NULL`，**非空后禁止修改**（仅允许未激活上级首次注册时从 `NULL` 原子回填一次） |
| `inviter_app_user_id` | `VARCHAR(64) NULL` | `INDEX(inviter_app_user_id)`，直属上级在芝麻/呆萌 App 侧的主账号 ID（用于锁死归属防改绑，以及上级后续注册小程序时自动唤醒下级） |
| `inviter_source` | `VARCHAR(24)` | 归属来源枚举：`APP_ZHIMA`（芝麻继承）/ `APP_DMJ`（呆萌继承）/ `MP_INVITE`（小程序邀请）/ `DIRECT`（直接用户） |
| `inviter_activated` | `TINYINT DEFAULT 0` | `1=直属上级已注册激活本小程序可正常分佣`，`0=无上级或继承的 App 上级尚未注册本小程序（下单期间上级份额归平台）` |
| `app_sync_status` | `TINYINT DEFAULT 1` | 双向同步状态：`1=已同步统一账号中心`，`0=待异步重试补偿回写` |
| `user_type` | `TINYINT` | `1=直接用户`（非 App 且无分享人），`2=好友用户`（非 App 且经小程序分享绑定），`3=App用户`（注册时手机号命中芝麻/呆萌存量 App 账号） |
| `paid_order_cnt` | `INT DEFAULT 0` | **本抖音返利小程序内**累计有效已付款子订单数（芝麻/呆萌老客首次进入从 0 起算，不继承 App 历史单数；**退单不回退**） |
| `order_privacy_enabled` | `TINYINT DEFAULT 0` | `1=开启隐私保护`（上级看不到商品图与标题） |
| `perm_blacklisted` / `perm_bl_reason` | `TINYINT / VARCHAR(255)` | **权限黑名单**（禁查券、禁提现、无邀请奖励、无好友返利） |
| `reward_blacklisted` / `reward_bl_reason` | `TINYINT / VARCHAR(255)` | **奖励黑名单**（禁获邀请奖励与好友返利，不影响本人查券提现） |
| `alipay_account_enc` / `alipay_name_enc` | `VARCHAR(255)` | 绑定支付宝账号与真实姓名（加密存储，展示脱敏） |
| `order_sync_read_at` | `DATETIME(3)` | 首页新订单同步条已读游标 |
| `chat_cleared_at` | `DATETIME(3)` | 清空记录游标（首页 7 天与查询记录 30 天均过滤早于此时间的数据） |

#### 2. `t_wallet_account`（用户资金账户表 · 与 `t_user` 1:1）
| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| `user_id` | `BIGINT PRIMARY KEY` | 用户 ID |
| `available_cents` | `BIGINT NOT NULL DEFAULT 0` | 当前可提现余额（`>= 0`） |
| `frozen_cents` | `BIGINT NOT NULL DEFAULT 0` | 提现审核中冻结金额（`>= 0`） |
| `pending_cents` | `BIGINT NOT NULL DEFAULT 0` | 待结算预估返利（可冗余维护或按订单汇总校准） |
| `debt_cents` | `BIGINT NOT NULL DEFAULT 0` | 待抵扣欠款（`>= 0`，后续新入账优先核销） |
| `total_withdrawn_cents` | `BIGINT NOT NULL DEFAULT 0` | 累计已成功提现金额 |
| `total_self_rebate_cents` | `BIGINT NOT NULL DEFAULT 0` | 累计已结算个人返利 |
| `total_friend_rebate_cents` | `BIGINT NOT NULL DEFAULT 0` | 累计已结算好友返利 |
| `version` | `BIGINT NOT NULL DEFAULT 0` | 乐观锁版本号 |

#### 3. `t_wallet_ledger`（资金流水表 · 只增不改）
| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| `id` | `BIGINT PRIMARY KEY` | 流水主键 |
| `biz_unique_key` | `VARCHAR(128)` | **`UNIQUE`** 幂等键（如 `SETTLE_SELF:{sub_order_no}`、`CLAWBACK_FRIEND:{event_id}`） |
| `user_id` | `BIGINT` | `INDEX(user_id, created_at DESC)` |
| `ledger_type` | `VARCHAR(32)` | 严格 8 枚举：`REBATE_IN`（返利到账）、`FRIEND_REBATE_IN`（好友返利到账）、`WITHDRAW_APPLY`（提现申请）、`WITHDRAW_OK`（提现成功）、`WITHDRAW_REFUND`（失败退回）、`WITHDRAW_REWARD`（提现奖励）、`CLAWBACK_SELF`（自动扣回）、`CLAWBACK_FRIEND`（好友返利扣回） |
| `available_delta_cents` | `BIGINT` | 可提现余额变动（正加负减） |
| `debt_delta_cents` | `BIGINT` | 待抵扣欠款变动（正增欠款、负抵扣核销） |
| `available_after_cents` / `debt_after_cents` | `BIGINT` | 变动后余额与欠款快照，方便对账追溯 |
| `platform` / `ref_order_no` / `ref_title` | `VARCHAR` | 关联订单号与商品名（提现类流水置空） |

### 4.2 抖音订单、扣回与提现域

#### 4. `t_order`（子订单表 · 按子订单独立建单）
| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| `id` | `BIGINT PRIMARY KEY` | 主键 |
| `platform` | `VARCHAR(16) DEFAULT 'douyin'` | 平台标识（首版固定 `douyin`，为多平台预留） |
| `sub_order_no` / `parent_order_no` | `VARCHAR(64)` | **`UNIQUE(platform, sub_order_no)`** |
| `item_id` / `item_title` / `item_img` | `VARCHAR` | 商品信息 |
| `plan_source` | `VARCHAR(32)` | `HIGH_COMM`（高佣库）/ `NORMAL`（普通库） |
| `user_id` / `inviter_id` / `inviter_app_user_id` | `BIGINT / BIGINT / VARCHAR` | 下单人 ID / 锁单时已激活的直属上级 ID（未激活 App 上级时 `inviter_id IS NULL` 且 `friend_rebate_cents = 0`，上级份额归平台）/ 上级 App 账号快照 |
| `link_status` / `is_claimed` | `TINYINT` | `0=未归属, 1=已归属`；`1=粘贴认领入库` |
| `order_status` | `VARCHAR(16)` | `PAID`（已付款）/ `RECEIVED`（已收货）/ `SETTLED`（已结算）/ `INVALID`（已失效） |
| `invalid_type` / `invalid_reason` | `VARCHAR` | `REFUND`（退款维权）/ `VIOLATION`（违规订单）+ 失效原因 |
| `pay_cents` / `commission_cents` | `BIGINT` | 实付款（分）/ 抖音联盟扣服务费后总佣金（分） |
| `loss_commission_cents` | `BIGINT DEFAULT 0` | 失效单损耗佣金（统计退款维权与违规佣金用） |
| `self_rebate_cents` / `friend_rebate_cents` / `platform_net_cents` | `BIGINT` | 自身返利 / 上级好友返利 / 平台净收益（补贴档可为负） |
| `config_version` / `hit_rule_type` / `hit_rule_desc` | `INT / VARCHAR` | 锁单快照：配置版本、命中规则类型与文案 |
| `self_ratio_bp` / `friend_ratio_bp` | `INT` | 锁单比例（万分比） |
| `wait_days` | `INT` | 锁定的确认收货等待天数（0=即收即结；部分退款不重算） |
| `risk_level_snap` | `VARCHAR(16)` | 订单风险等级标签快照（低/中/高风险） |
| `paid_at` / `received_at` / `expect_settle_at` / `settled_at` | `DATETIME(3)` | 关键时间轴；`INDEX(order_status, expect_settle_at)` 支撑到期扫表结算 |

#### 5. `t_order_manual_log`（手动结算 / 改等待操作日志）
- 核心字段：`id`、`sub_order_no`、`action_type`（`CHANGE_WAIT_DAYS` / `SETTLE_NOW`）、`before_days`、`after_days`、`operator_id`、`operator_name`、`reason`（必填）、`created_at`。

#### 6. `t_clawback_record`（维权/违规扣回记录表）
- 核心字段：`id`、`event_unique_key`（**`UNIQUE`** 防联盟重复回调）、`sub_order_no`、`user_id`、`role_type`（`SELF` / `FRIEND_PARENT`）、`invalid_type`、`need_cents`、`deduct_available_cents`、`to_debt_cents`、`status`（`DONE` / `PARTIAL_DEBT` / `RECOVERED`）。

#### 7. `t_withdraw_order`（提现审核与打款单表）
| 字段 | 类型 | 约束 / 说明 |
|---|---|---|
| `id` / `withdraw_no` | `BIGINT / VARCHAR(32)` | `UNIQUE(withdraw_no)`，同步作为支付宝 `out_biz_no` |
| `client_request_id` | `VARCHAR(64)` | **`UNIQUE(user_id, client_request_id)`** 防前端重复提交 |
| `user_id` | `BIGINT` | `INDEX(user_id, created_at DESC)` |
| `amount_cents` / `fee_cents` / `actual_cents` | `BIGINT` | 提现本金 / 手续费 / 实际支付宝打款额 |
| `reward_cents` / `reward_type_id` / `reward_status` | `BIGINT / VARCHAR` | 锁定满额奖励金额、命中的奖励类型与发放状态（`NONE/PENDING/PAID/CANCELLED`） |
| `alipay_account_snap` / `alipay_name_snap` | `VARCHAR(255)` | **提交提现瞬间的加密收款快照**（后续改绑支付宝不影响在途单） |
| `health_score_snap` / `risk_level_snap` / `risk_hits_json` | `INT / VARCHAR / JSON` | 提交时的健康分、风险等级与命中风控规则快照 |
| `audit_mode` | `VARCHAR(16)` | `AUTO`（低风险小额自动）/ `MANUAL`（超限人工）/ `RISK_MANUAL`（中高危风控人工） |
| `stage` | `VARCHAR(16)` | 严格 3 态：`PENDING`（待审核）/ `APPROVED`（已通过）/ `REJECTED`（未通过） |
| `payout_state` | `VARCHAR(16)` | 内部打款子状态：`INIT` / `PAYING`（已调支付宝待确认）/ `SUCCESS` / `FAILED` |
| `fail_sub_type` / `fail_reason` | `VARCHAR` | `MANUAL_REJECT`（人工驳回）/ `ALIPAY_FAIL`（支付宝打款失败）+ 具体原因 |
| `alipay_order_id` | `VARCHAR(64)` | 支付宝成功打款单号 |
| `reviewer_id` / `reviewer_name` / `reviewed_at` | `BIGINT / VARCHAR / DATETIME` | 审核人与时间 |

### 4.3 查券会话、风控、黑名单与配置域

| 表名 | 核心职责与关键索引 |
|---|---|
| `t_query_chat_log` | 存首页 7 天聊天流与查询记录 30 天记录（`user_id`, `msg_role`, `tpl_id`, `input_text`, `payload_json`, `created_at`）；定时清理超 35 天冷数据，清空操作仅更新 `t_user.chat_cleared_at` 实现 O(1) 毫秒清屏。 |
| `t_claim_attempt_log` | 记录每次订单号认领校验（`user_id`, `biz_date`, `sub_order_no`, `result_code`, `created_at`），支撑每日认领上限与失败风控统计。 |
| `t_risk_event` | 记录用户风险行为原子事件（`user_id`, `event_type`, `sub_order_no`, `occurred_at`），支撑近 7 天 / 近 30 天 / 累计滑动窗健康分重算。 |
| `t_blacklist_log` | 记录权限黑名单与奖励黑名单每次加黑 / 移出（`user_id`, `bl_type`, `action`, `reason`, `operator_name`, `created_at`）。 |
| `t_config_version` | 版本化配置表（`version PRIMARY KEY`, `levels_json`, `guard_json`, `wait_tiers_json`, `risk_json`, `withdraw_json`, `reward_json`, `templates_json`, `reply_meta_json`, `changed_part`, `change_summary`, `reason`, `operator_name`, `created_at`）；当前生效配置缓存在 Redis `cfg:active`，保存新版本原子刷新。 |
| `t_special_rule_item` / `t_special_group` / `t_special_group_member` / `t_special_rule_user` | 定向返利三类实体表；其中 `t_special_group_member` 设 `UNIQUE(user_id)`，迁入新分组时在一个事务内 `DELETE + INSERT` 确保每人最多属 1 组。 |
| `t_daily_stat_snapshot` | 按日（北京时间）与用户类型（`1=直接用户 / 2=好友用户 / 3=App用户`）汇总查券数、有效单、GMV、有效佣金、退款维权佣金、违规佣金、双层返利、提现与奖励支出，供工作台、数据概况与用户价值秒级渲染。 |

---

## 五、后端核心引擎、状态机与并发安全

### 5.1 芝麻/呆萌 App 账号双向打通、注册仲裁与上级唤醒引擎

小程序用户系统与芝麻知妈 / 呆萌价 App 用户系统采用 **「账号与 1 级上级双向打通，钱包与双层杀熟单数保持小程序独立」** 架构，全量注册流程严格执行以下 4 段防重与防撬客机制：

1. **手机号为主键 + 分布式防并发锁**：
   - 新用户通过 `POST /api/mp/auth/register` 提交 `jsCode + phoneCode + inviterCode`；后端调用微信接口换取 `openid`、`unionid` 及规范化 11 位手机号，计算 `phone_hash` 并获取 Redis 分布式锁 `lock:reg:phone:{phoneHash}`（TTL 15s），防止多设备并发注册产生双账号或竞态改绑。
   - **严禁异常降级放行（防撬老客底线）**：调用芝麻/呆萌统一用户中心接口按手机号查重时，若接口超时或返回 5xx，**必须直接失败返回「网络开小差，请稍后重试」**，严禁静默降级按小程序 `inviterCode` 直接注册，杜绝因接口抖动导致大量 App 老客被错误绑定给陌生分享人。
2. **双 App 查重与归属仲裁算法**：
   ```text
   Step 1: 调统一用户中心 lookup-by-phone(phoneHash)，同时返回芝麻知妈（ZHIMA）与呆萌价（DMJ）命中的账号列表 apps[]
           每项包含 { appSource, appUserId, registeredAt, parentAppUserId }
   Step 2: 判定是否为 App 老用户与直属上级裁决：
           - 若 apps[] 非空（命中至少一个 App 账号）：
             a) 取 apps[] 中 parentAppUserId IS NOT NULL 的子集 withParent[]；
             b) 若 withParent[] 非空：
                按 registeredAt ASC 排序取【注册时间最早】的记录 chosen（双 App 同号均有上级时严格取最早注册 App 的上级；仅一端有上级时自然取该端）；
                → 忽略本次小程序 inviterCode！
                → 关联 app_user_id = chosen.appUserId, app_source = chosen.appSource；
                → 设 inviter_source = APP_ZHIMA / APP_DMJ, inviter_app_user_id = chosen.parentAppUserId, user_type = 3（App用户）；
                → 查本地 t_user WHERE app_user_id = chosen.parentAppUserId：
                  * 已注册本小程序 → 写入 inviter_id = parent.id, inviter_activated = 1（正常分佣）；
                  * 未注册本小程序 → 写入 inviter_id = NULL, inviter_activated = 0（锁死归属不改绑，激活前下单上级份额归平台）。
             c) 若 withParent[] 为空（查到的全部 App 账号均无上级）：
                按 registeredAt ASC 取最早注册账号 chosen；关联 app_user_id, app_source；
                → 若本次携带有效 inviterCode（查得分享人 S 且 S.phone_hash != 当前手机号）：
                  绑定 inviter_id = S.id, inviter_app_user_id = S.app_user_id, inviter_source = MP_INVITE, inviter_activated = 1, user_type = 3（App用户）；
                  并调统一用户中心 bind-parent-if-empty(appUserId, S.app_user_id) 条件回写（仅当 App 侧上级仍为空时幂等写入，绝不覆盖并发产生的 App 上级）。
                → 否则设 inviter_source = DIRECT, inviter_activated = 0, user_type = 3（App用户）。
           - 若 apps[] 为空（非芝麻/呆萌老用户，纯新客）：
             → 有有效非本人 inviterCode 分享人 S → 绑定 S（inviter_source = MP_INVITE, inviter_activated = 1, user_type = 2）；
             → 无分享人 → 直接用户（inviter_source = DIRECT, inviter_activated = 0, user_type = 1）；
             → 同步调统一用户中心 sync-register(phone, parentAppUserId) 幂等新建基础账号并写入直属上级，获取返回 app_user_id（若回写短暂失败置 app_sync_status = 0 入异步补偿队列，确保用户后续下载 App 时自动沿用同一账号与上级）。
   Step 3: 写入本地 t_user（paid_order_cnt 固定从 0 起算，不继承 App 历史单数）与 t_wallet_account（独立小程序钱包）。
   ```
3. **未激活 App 上级后注册自动唤醒（不追溯历史单）**：
   - 任意用户 A 完成小程序注册并落库 `t_user`（拿到 `A.id` 与 `A.app_user_id`）后，同事务或紧随原子执行批量唤醒：
     ```sql
     UPDATE t_user
     SET inviter_id = :A_mp_user_id,
         inviter_activated = 1,
         updated_at = NOW(3)
     WHERE inviter_app_user_id = :A_app_user_id
       AND inviter_id IS NULL;
     ```
   - 唤醒完成后，此前已挂靠在 A 名下的下级 B 立即进入 A 的「好友明细」列表；**此后 B 新付款 / 新认领的子订单开始正常向 A 计算并结算 1 级好友返利**；A 激活前 B 已锁单（待结算或已结算）的历史订单保持原锁单快照不变（原上级份额已归平台），**绝不追溯补发**。
4. **严格边界校验**：
   - 即使 App 侧支持多级代理分润，小程序分佣引擎只读 `t_user.inviter_id` 这一层直属上级，**不做二级及以上级联分佣**；
   - 禁止自邀循环绑定（校验 `S.id != newUser.id && S.phone_hash != newUser.phone_hash` 且校验不构成 `A → B → A` 互绑）。

### 5.2 抖音查券双库并发与 11 套回复路由

1. **输入识别管道**：收到用户输入文本 `rawText` → 先检查用户 `perm_blacklisted`（若命中直接返回温和拦截提示，不调用上游）→ 判断是否纯 18--20 位数字（路由订单号认领）→ 判断是否命中后台配置的推荐触发词（路由模板 5 `抖音推荐列表`）→ 提取文本中所有抖音口令/链接（最多 5 条防恶意大文本）。
2. **双库并发查券（单商品）**：并行请求抖音精选联盟「高佣商品库（团长/活动计划）」与「普通商品库（常规计划）」：
   - 仅命中普通库 → 按当前用户规则试算预估返利，渲染模板 1（`抖音低佣查询成功`，卡片置顶 + 下方文案 + 内部底部「联系客服」按钮）；
   - 仅命中高佣库 → 渲染模板 3（`抖音高佣查询成功`）；
   - 两库同时命中 → 分别计算两套预估返利并生成双链口令，渲染模板 4（`抖音高低佣查询成功`，默认选中高佣，可切换普通链接，不展示差额文案）。
3. **归属追踪标识**：转链时向抖音接口传入稳定追踪参数 `external_info = "u_" + user_id`（长度与字符集严格按抖音联盟文档编码），用于订单回调自动归属。

### 5.3 订单同步、认领与双层分佣锁单引擎

1. **增量同步与兜底**：定时任务每 1 分钟按「订单更新时间」拉取最近 10 分钟窗口（重叠 9 分钟防漏单），另设每小时补扫近 24 小时兜底；按 `(platform, sub_order_no)` 幂等 Upsert。
2. **分佣优先级匹配器（命中即停）**：
   ```text
   Step 1: 查 t_special_rule_user（生效中指定用户）→ 命中则取 (self_bp, friend_bp)
   Step 2: 查 t_special_group_member JOIN t_special_group（生效中分组）→ 命中则取 (self_bp, friend_bp)
   Step 3: 查 t_special_rule_item（生效中且在有效期内指定商品）→ 命中则取 (self_bp, friend_bp)
   Step 4: 走用户等级 × 佣金上限矩阵：
           - 若启用高客单保护且 (pay_cents >= pay_threshold || comm_cents >= comm_threshold)：
             直接取最高单数老客等级（如钻石会员），并按单笔封顶 cap_cents 截断自身返利；
           - 否则按 t_user.paid_order_cnt 定位等级，再按 comm_cents <= max_comm_cents 命中首条档位。
   Step 5: 校验权限、奖励黑名单与上级激活状态：
           - 下单人 perm_blacklisted = 1 → 自身与上级返利均置 0；
           - 下单人无上级 || inviter_activated = 0（继承的 App 上级未注册激活本小程序）|| 上级 perm_blacklisted = 1 || 上级 reward_blacklisted = 1 → 上级返利置 0，原份额归平台。
   Step 6: 精确整数算佣：
           - self_cents = floor(comm_cents * self_bp / 10000)（高客单封顶时再 min(self_cents, cap_cents)）
           - friend_cents = floor(comm_cents * friend_bp / 10000)
           - platform_net_cents = comm_cents - self_cents - friend_cents
   Step 7: 锁定结算等待天数：
           - 按预估佣金 comm_cents >= min_comm_cents 从高到低命中 5 档等待天数（默认 100→45 / 50→30 / 30→20 / 20→15 / 10→7，<10→0 天）。
   ```
3. **锁单与部分退款不变性**：
   - 订单首次归属付款成功时原子 `paid_order_cnt = paid_order_cnt + 1`，并永久锁定 `config_version`、`self_ratio_bp`、`friend_ratio_bp`、`wait_days`；
   - 确认收货前发生部分退款、联盟佣金变化时，仅按锁定比例重算 `self_rebate_cents` / `friend_rebate_cents` / `platform_net_cents`，**绝不重新分档 `wait_days`**；
   - 订单确认收货时：若 `wait_days === 0`，直接触发即时结算；若 `wait_days > 0`，计算 `expect_settle_at = received_at + wait_days * 24h` 并下发模板 2（`订单等待`）气泡 + 微信订阅消息。
4. **订单号认领防爆破与并发锁**：
   - 先用 Redis `INCR claim:daily:{userId}:{yyyyMMdd}` 校验日上限（默认 10 次/日）；
   - 获取分布式锁 `lock:claim:{subOrderNo}`（TTL 10s）；
   - 查本地 `t_order`（仅限走我方推广位的记录；必要时实时调抖音联盟单单查询补拉）：
     - 查无记录 → 写入 `t_claim_attempt_log(NOT_FOUND)`，若近 7 天失败达风控阈值写 `t_risk_event`，返回模板 7（`抖音找不到订单`）；
     - 已有归属（`link_status = 1`）→ 返回模板 6（`抖音订单已被绑定`，绝不返回已归属人信息）；
     - 下单时间超过 `claimValidDays`（默认 7 天）→ 拒绝认领；
     - 满足条件 → 事务内绑定 `user_id`、`inviter_id`、标记 `is_claimed = 1`、执行上述 7 步锁单分佣并返回模板 8（`抖音订单绑定成功`）。

### 5.4 上下级同生同灭结算、自动扣回与防死锁事务

```mermaid
stateDiagram-v2
    [*] --> PAID: 抖音同步已付款 / 认领成功
    PAID --> RECEIVED: 确认收货（计算 expect_settle_at）
    PAID --> INVALID: 取消 / 售中退款 / 联盟违规
    RECEIVED --> SETTLED: wait_days=0 即结 / 到期自动结 / 运营手动立即结
    RECEIVED --> INVALID: 收货后退款 / 联盟违规
    SETTLED --> INVALID: 售后维权 / 违规 → 触发上下级独立扣回（不足记待抵扣）
```

1. **多账户加锁顺序铁律（防死锁）**：凡在同一事务中操作下单人 `U1` 与上级 `U2` 的 `t_wallet_account`，**强制按 `min(U1, U2) → max(U1, U2)` 升序执行 `SELECT ... FOR UPDATE`**。
2. **结算入账（自动到期 & 手动立即结算共用同一事务服务）**：
   - 条件更新 `UPDATE t_order SET order_status='SETTLED', settled_at=NOW() WHERE id=? AND order_status='RECEIVED'`（影响行数 = 0 直接幂等返回，天然阻止「已付款」订单被手动立即结算）；
   - 对下单人（`self_rebate_cents > 0`）与上级（`friend_rebate_cents > 0`）分别执行「**先抵扣待抵扣欠款，余款入可提现余额**」：
     - `offset = min(debt_cents, credit_cents)`
     - `available_add = credit_cents - offset`
     - 更新 `t_wallet_account` 并插入 `t_wallet_ledger`（幂等键 `SETTLE_SELF:{sub_order_no}` / `SETTLE_FRIEND:{sub_order_no}`）；
   - 事务提交后异步发送模板 11（`订单结算`）气泡 + 微信订阅消息。
3. **售后维权 / 违规自动扣回（上下级独立执行）**：
   - 接收联盟维权/违规事件并校验 `event_unique_key` 幂等；
   - 若订单未结算（`PAID` / `RECEIVED`）：直接置 `INVALID`、记录 `loss_commission_cents`、`invalid_type`、`invalid_reason`，下发模板 9（`订单取消`）；
   - 若订单已结算（`SETTLED`）：置 `INVALID` 并分别对下单人与上级执行扣回：
     - `deduct_avail = min(available_cents, need_cents)`
     - `to_debt = need_cents - deduct_avail`
     - 更新 `available_cents -= deduct_avail`、`debt_cents += to_debt`，写入 `t_clawback_record` 与 `t_wallet_ledger`；
   - **并发在途提现保护**：扣回若发现该用户存在 `PENDING`（待审核）提现且产生了新欠款 `to_debt > 0`，在提现审核列表标红预警；审核员驳回该提现时，退回本金自动走「先抵扣 `debt_cents`、余款回 `available_cents`」的统一退款逻辑，杜绝带欠款套现。

### 5.5 健康分滑动窗风控与支付宝打款闭环

1. **账号健康分实时计算**：
   - `health_score = max(0, 100 - sum(命中且处理方式为「累计风险分」的启用规则分值))`；
   - 每条规则先查时间窗（近 7 天 / 近 30 天 / 累计）内的有效样本数 `sample_cnt`，**仅当 `sample_cnt >= min_sample` 时才评估占比或次数阈值**（避免新客 1 单退货即 100% 退单被误杀）；时间窗过期后自然滚落，无需人工清零。
   - 提现分流策略：
     - `perm_blacklisted = 1` → 直接拦截禁止提交；
     - 低风险（`health >= lowMinHealth`）且 `amount < manualFrom` → 自动审批并异步发起支付宝打款；
     - 中风险或低风险超额 → 置 `PENDING` 进入人工审核；
     - 高风险（`health <= highMaxHealth`）→ 按配置执行「强制人工高危复核」或「前端拦截禁止提交」。
2. **支付宝单笔转账三态状态机（`alipay.fund.trans.uni.transfer`）**：
   - 提交提现事务：行锁校验 `available_cents >= amount_cents`、单笔限额、当日次数（`PENDING + APPROVED`）、满额奖励当日剩余次数 → 扣减 `available_cents`、增加 `frozen_cents` → 拍收款快照与风控快照 → 落库 `t_withdraw_order` + `WITHDRAW_APPLY` 流水。
   - 发起打款前先用 CAS 将 `payout_state` 从 `INIT` 置为 `PAYING`（防重复打款），以 `out_biz_no = withdraw_no` 调用支付宝接口：
     - **明确成功**：事务内扣减 `frozen_cents`、累加 `total_withdrawn_cents`、置 `stage='APPROVED'`、`payout_state='SUCCESS'`、记 `WITHDRAW_OK` 流水；若锁定 `reward_cents > 0`，同事务将奖励入账 `available_cents`（优先抵扣欠款）并记 `WITHDRAW_REWARD` 流水。
     - **明确失败**（如支付宝实名不匹配、账号异常）：事务内置 `stage='REJECTED'`、`payout_state='FAILED'`、`fail_sub_type='ALIPAY_FAIL'`，释放 `frozen_cents` 退回账户（先抵扣 `debt_cents`、余款回 `available_cents`），记 `WITHDRAW_REFUND` 流水，自动释放当日提现次数与满额奖资格。
     - **网络超时 / 未知状态**：**严禁立即退回本金！** 保持 `payout_state='PAYING'`，由补偿任务按 `10s / 30s / 2min / 10min` 退避调用 `alipay.fund.trans.common.query` 查单确认终态后再结算或退回，彻底杜绝双付资金损失。

---

## 六、前后端核心 API 接口清单

> 统一返回包装：`{ code: 0, message: "ok", data: ... }`；用户端前缀 `/api/mp`，管理后台前缀 `/api/admin`；所有金额字段均返回整型分（或同时提供格式化元字符串，前后端联调约定统一即可）。

### 6.1 微信小程序端接口（19 个核心接口）

| 模块 | Method & Path | 核心职责与要点 |
|---|---|---|
| **登录与用户** | `POST /api/mp/auth/login` | `wx.login` 静默换态；已注册用户直接签发 Token，未注册新用户返回 `needPhoneRegister: true` 引导微信一键授权手机号 |
| | `POST /api/mp/auth/register` | 提交 `jsCode + phoneCode + inviterCode`；查芝麻/呆萌老客仲裁上级、双向同步统一账号中心、唤醒名下待激活下级并签发 Token |
| | `GET /api/mp/user/profile` | 返回用户脱敏信息、余额概况、隐私开关、支付宝绑定态（**严禁返回等级/杀熟比例/黑名单内部词**） |
| | `PATCH /api/mp/user/privacy` | 切换「隐私保护」开关，实时作用于上级订单脱敏 |
| | `PUT /api/mp/user/alipay` | 绑定/修改支付宝账号与真实姓名（不影响在途提现快照） |
| **首页查券与认领** | `POST /api/mp/query/parse` | 解析单条/多条抖音口令、匹配推荐词或路由订单号认领；返回商品置顶卡片 + 模板回复 |
| | `POST /api/mp/query/clipboard-preview` | 剪贴板口令轻量预解析（不落聊天流） |
| | `GET /api/mp/chat/list` | 拉取聊天记录（`scope=home` 近 7 天 / `scope=history` 近 30 天，支持关键词搜） |
| | `POST /api/mp/chat/clear` | 更新 `chat_cleared_at` 同步清空首页与查询记录 |
| | `GET /api/mp/orders/sync-badge` | 查询未读已付款订单笔数与预计返利总额（最长回溯 7 天，剔除失效单） |
| | `POST /api/mp/orders/sync-read` | 推进已读游标并关闭同步提示条 |
| **订单与邀请** | `GET /api/mp/orders` | 我的订单分页列表（支持 `source=all/self/friend`、`status`、`keyword`；好友隐私开启时服务端直接脱敏） |
| | `GET /api/mp/orders/:subOrderNo` | 订单与结算明细抽屉（含抵扣欠款明细、预计结算时间） |
| | `GET /api/mp/invite/overview` | 邀请页聚合数据：脱敏轮播播报、累计提成、好友数、拉新奖励开关、5:4 分享图 URL |
| | `GET /api/mp/invite/friends` | 好友明细分页列表（昵称脱敏、注册时间、订单数、贡献返利） |
| | `GET /api/mp/invite/friends/:friendId/orders` | 单个好友专属订单列表（遵循好友隐私保护开关） |
| **提现与订阅** | `GET /api/mp/withdraw/config` | 返回最低/最高限额、手续费、当日剩余次数、满额奖励总开关与生效档位 |
| | `POST /api/mp/withdraw/apply` | 提现申请（强制 `clientRequestId` 幂等，黑名单温和提示） |
| | `GET /api/mp/wallet/ledger` | 提现页账户流水（筛选 `all/income/clawback/withdraw`） |
| | `POST /api/mp/subscribe/report` | 上报微信订阅消息授权结果，累加模板可发配额 |

### 6.2 管理后台接口（24 个核心接口）

| 模块 | Method & Path | 核心职责与要点 |
|---|---|---|
| **工作台与报表** | `GET /api/admin/dashboard` | 3 项待办计数（含高危标注）、今日核心指标、最近自动扣回速览 |
| | `GET /api/admin/stats/overview` | 数据概况（日期区间 + 预估/结算双口径 + 退款维权与违规佣金 + 每日趋势） |
| | `GET /api/admin/stats/user-value` | 用户价值对比（`直接用户 / 好友用户 / App用户 / 全量合计`） |
| **订单明细** | `GET /api/admin/orders` | 订单分页列表（默认当天，支持状态、失效专项、风险等级、归属状态与关键词） |
| | `GET /api/admin/orders/:subOrderNo` | 订单详情抽屉（三层拆解、锁单规则、时间轴、手动日志） |
| | `POST /api/admin/orders/:subOrderNo/settle-control` | 结算控制：`mode=WAIT_DAYS`（已付款/已收货均可）或 `mode=SETTLE_NOW`（仅已收货，上下级同步入账）；**必填原因** |
| **用户与统一抽屉** | `GET /api/admin/users` | 用户分页列表（支持账户状态、用户类型 `直接用户 / 好友用户 / App用户`、风险等级、双黑名单筛选） |
| | `GET /api/admin/users/:userId/summary` | 统一右侧用户抽屉上半区（基础归属、5 项资产、累计返利、健康分与风控命中） |
| | `GET /api/admin/users/:userId/orders` | 抽屉「订单详情」Tab（与订单明细同口径，支持状态与处罚失效单过滤） |
| | `GET /api/admin/users/:userId/withdraws` | 抽屉「提现详情」Tab |
| | `GET /api/admin/users/:userId/ledger` | 抽屉「余额变动明细」Tab（含 8 类筛选） |
| | `GET /api/admin/users/:userId/rewards` | 抽屉「营销奖励」Tab |
| | `GET /api/admin/users/:userId/friends` | 抽屉「好友详情」Tab（支持继续下钻） |
| | `POST /api/admin/users/:userId/blacklist` | 权限黑名单 / 奖励黑名单独立拉黑或移出（`blType=PERM/REWARD`，必填原因） |
| **财务中心** | `GET /api/admin/withdraws` | 提现审核分页列表（3 态 Tab 计数 + 风险等级 + 审核方式 + 搜索） |
| | `POST /api/admin/withdraws/:withdrawNo/approve` | 审核通过并发起支付宝单笔转账 |
| | `POST /api/admin/withdraws/:withdrawNo/reject` | 审核驳回（必填理由，本金退回先抵待抵扣） |
| | `GET /api/admin/ledger` | 资金流水 8 枚举全量分页查询 |
| **参数配置** | `GET /api/admin/config/active` | 一次性拉取当前生效全量配置及版本号 |
| | `POST /api/admin/config/save` | 原子保存全量草稿生成新版本（必填修改原因，写入修改记录） |
| | `GET /api/admin/config/logs` | 配置修改记录分页列表 |
| | `POST /api/admin/special/items/parse` | 解析抖音商品口令/链接回显名称、商品 ID、券后价、联盟佣金与商品库来源 |
| | `GET / POST / DELETE /api/admin/special/groups/:id/members` | 分组详情与按昵称/手机/邀请码/用户 ID 检索添加/移出成员 |
| | `GET /api/admin/users/lookup` | 轻量用户检索接口（供新建分组与添加指定用户弹窗使用） |

### 6.3 芝麻/呆萌 App 统一用户中心内部对接契约（3 个内部接口）

| Method & Path | 核心职责与幂等约定 |
|---|---|
| `POST /internal/app-uc/user/lookup-by-phone` | 入参 `phoneHash` / AES 加密手机号，并发查询芝麻知妈与呆萌价两套用户库，返回命中的账号列表（含 `appSource`、`appUserId`、`registeredAt`、`parentAppUserId`）；接口异常禁止降级放行 |
| `POST /internal/app-uc/user/sync-register` | 小程序纯新客注册后双向建档，入参手机号、微信 `unionid` 与直属上级 `parentAppUserId`，按手机号幂等返回 `appUserId`（防止用户后续安装 App 改绑） |
| `POST /internal/app-uc/user/bind-parent-if-empty` | App 原无上级老客在小程序绑定分享人后条件回写上级，服务端执行 `UPDATE ... SET parent_id = ? WHERE user_id = ? AND parent_id IS NULL`，绝不覆盖已有 App 上级 |

---

## 七、安全合规、对账监控与研发排期建议

### 7.1 安全与风控合规底线

- **敏感信息加密**：手机号、支付宝账号、收款人真实姓名采用 AES-256-GCM 加密落库，密钥交 KMS/环境变量托管；日志自动脱敏，禁止打印明文。
- **接口防刷与鉴权**：查券接口按用户做令牌桶限流（如 30 次/分钟）防上游配额被打爆；管理后台启用登录态 + CSRF 防护 + 全量写操作审计日志（留存操作人、IP、变更前后快照与原因）。
- **外部回调验签**：抖音精选联盟回调与支付宝异步通知强制校验平台签名，且严禁依赖客户端传入的任何价格、佣金或返利比例参数。

### 7.2 资金监控与自动对账告警

1. **T+1 三层守恒巡检**：每日凌晨校验所有有效订单 `SUM(self + friend + platform_net) === SUM(commission)`，差异 ≠ 0 立即发 P0 告警。
2. **钱包与流水一致性核对**：每日抽检/全量校验 `t_wallet_account.available_cents === SUM(t_wallet_ledger.available_delta_cents)` 及 `debt_cents >= 0`，守住账本不平零容忍红线。
3. **打款超时与同步延迟监控**：存在超 15 分钟未决的 `PAYING` 提现单、或抖音订单同步延迟超 5 分钟时触发钉钉/飞书告警。

### 7.3 建议研发里程碑（4 周交付节奏）

| 阶段 | 核心交付物 | 验收卡点 |
|---|---|---|
| **W1：底座与外部联调** | MySQL 14 张核心表建表（含 App 双向打通字段）、芝麻/呆萌统一用户中心查重与回写联调、版本化配置中心、抖音双库查券/订单同步 Demo、支付宝转账沙箱与微信 4 类订阅模板申请 | App 老客查重仲裁与双向回写跑通、抖音双库并发跑通、支付宝转账三态查单跑通 |
| **W2：核心引擎与小程序端** | 锁单分佣引擎、认领防爆破、上下级同步结算与扣回抵扣事务；小程序 7 个页面 1:1 还原与联调 | 通过 `TEST_CASES.md` 全部用户端 25 条用例 |
| **W3：管理后台与风控闭环** | 后台 13 页（固定上下与右侧操作栏 + 3 档自适应）、统一右侧用户抽屉、订单顶部操作条、滑动窗健康分与双黑名单 | 通过 `TEST_CASES.md` 全部后台 19 条用例 |
| **W4：资金红线回归与灰度** | 并发扣回/提现压测、支付宝超时补偿演练、P0 资金 10 条红线全量验收、白名单代理灰度放量 | 10 条 P0 红线 100% 通过，账目日检零误差 |
