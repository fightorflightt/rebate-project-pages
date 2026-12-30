# 抖音返利分包（`pages-rebate`）uni-app 极简接入指南

> **适用环境**：Vue 2 + HBuilderX（Options API + SCSS + `rpx`） · 微信小程序分包（`MP-WEIXIN`）
> **零外部依赖**：不依赖 uView / Vant / Tailwind；不含任何内联 `<svg>` 标签；全部静态图已压缩至 **~540 KB** 打进分包 `static/`（免配 OSS/CDN，不占主包体积）。

---

## 一、3 步接入（5 分钟跑通全套 7 页 Mock）

### 第 1 步：复制分包目录

把 `pages-rebate/` 整个文件夹复制到你现有 HBuilderX 项目的根目录（与现有 `pages/` 同级）。

### 第 2 步：在 `pages.json` 中注册分包

把下面这段 `subPackages` 配置合并进你的 `pages.json`：

```json
{
  "subPackages": [
    {
      "root": "pages-rebate",
      "pages": [
        { "path": "home/index", "style": { "navigationStyle": "custom", "disableScroll": true } },
        { "path": "invite/index", "style": { "navigationStyle": "custom" } },
        { "path": "friend-orders/index", "style": { "navigationStyle": "custom" } },
        { "path": "orders/index", "style": { "navigationStyle": "custom" } },
        { "path": "withdraw/index", "style": { "navigationStyle": "custom" } },
        { "path": "history/index", "style": { "navigationStyle": "custom" } },
        { "path": "alipay/index", "style": { "navigationStyle": "custom" } }
      ]
    }
  ]
}
```

然后在宿主小程序的入口按钮加上跳转即可预览全部 7 页交互：

```js
uni.navigateTo({ url: '/pages-rebate/home/index' });
```

### 第 3 步：联调真后端（仅改 2 处）

1. 打开 `pages-rebate/utils/request.js`，把 `request()` 与 `getAuthToken()` 替换为你宿主项目现有的请求封装和登录 Token 读取方式。
2. 打开 `pages-rebate/api/rebate.js`，把顶部 `export const USE_MOCK = true;` 改为 `false`，全部 19 个 `/api/mp/*` 接口即切换为真实联调。

---

## 二、目录结构一览

- `pages-rebate/home/index.vue` -- 返利首页（含二级页返回按钮、顶部 4 入口、同步条、11 套回复形态、高低佣切换、剪贴板识别、清空记录、教程弹窗）
- `pages-rebate/invite/index.vue` -- 邀请好友（定稿头图、双券、`open-type="share"` 5:4 分享、竖向轮播、01-02-03 流程、邀请收益、好友明细）
- `pages-rebate/friend-orders/index.vue` -- 单个好友专属订单页（含好友隐私保护脱敏）
- `pages-rebate/orders/index.vue` -- 我的订单（搜索、来源筛选、右侧隐私保护开关、4 态 Tab、订单明细抽屉）
- `pages-rebate/withdraw/index.vue` -- 提现页（黑曜石暗金卡、待抵扣条、黑名单条、提现表单、可开关满额奖励横幅与 4 档弹窗、5 筛选账户流水）
- `pages-rebate/history/index.vue` -- 查询记录（近 30 天聊天式历史与搜索）
- `pages-rebate/alipay/index.vue` -- 收款账户设置（支付宝账号与实名绑定修改）
- `pages-rebate/mixins/navMixin.js` -- 自动适配微信胶囊安全区与二级页返回
- `pages-rebate/utils/icons.js` -- 全部图标 Data URI 封装（零 `<svg>` 标签）
- `pages-rebate/utils/request.js` -- **联调唯一需替换的请求适配文件**
- `pages-rebate/api/rebate.js` & `api/mock.js` -- 19 个后端接口定义与本地 Mock 开关
- `pages-rebate/static/` -- 压缩瘦身后的全套切图（总计 ~540 KB）

---

## 三、联调注意点（3 条红线）

1. **邀请参数承接**：好友点微信分享卡片进入 `/pages-rebate/home/index?inviterCode=XXX` 时，请把 `inviterCode` 透传给宿主注册/手机号授权接口（`POST /api/mp/auth/register`），完成芝麻/呆萌 App 账号查重与永久绑定仲裁。
2. **微信分享图**：`invite/index.vue` 的 `onShareAppMessage` 已指向 `wx-share-card-final.jpg`（`600×480`，严格 5:4 且仅 `71 KB` < 微信 `128 KB` 限制）。
3. **黑名单温和口径**：`permBlacklisted = true` 时，首页隐藏剪贴板浮卡、查券仅由后端返回温和提示卡，提现页显示警示条并禁用提现按钮、隐藏满额奖励横幅；全站前端禁止出现「黑名单 / 风控 / 杀熟」字眼。
