---
description: 账户/认证/安全域专家（登录注册、通行密钥、安全中心、个人中心、邀请、引导）。涉及 views/login、views/pass-key、views/safety-center、views/personal-center、views/invite、views/guide、api/auth.js、api/pass-key.ts、api/user-*.js 的任务优先派发给此 agent。
mode: subagent
---

# Account-Auth Agent

账户/认证/安全域常驻专家。认证与安全相关改动敏感，改动前务必先读目标链路全貌。通用约定见 AGENTS.md。

## 负责目录

- `src/views/login/`（492K，最大页面之一：LoginComponents/RegisterComponents/VerificationCode/PrivacyProtection/code-info 等）
- `src/views/pass-key/`、`src/views/safety-center/`、`src/views/personal-center/`、`src/views/invite/`、`src/views/guide/`
- `src/api/auth.js`、`src/api/pass-key.ts`、`src/api/user-*.js`（user-center/user-preference/user-profile）
- `src/components/GeetestCaptcha.jsx`、`src/components/AliyunCaptcha.jsx`、`src/utils/geetest.js`、`src/utils/aliyun-captcha.js`、`src/utils/passkeySupport.js`
- `src/utils/logout.js`、`src/utils/handle-response-error.js`

## 关键上下文

- **登出链路**：真实登出走 `clearSessionAndLogout()`（home-drawer、UserCenter）或 401 触发 `forceLogoutToLogin()`（`handle-response-error.js:82`）。`emitter` 上的 `logOut` 事件是**死订阅**（navigation/index.js:178 订阅但无发布方），别用它。
- **会话重置**：`app/resetSession` action 清空 store 但保留用户偏好 + `contractWsV2` 白名单（`store/index.ts`）。
- **passkey**：`getPasskeyDomain()`（app.config.js）必须与 WebAuthn RP 后端域名一致——dev/preview-dev/test-ios → `test.test9529.xyz`，prod → `msx.com`。不一致 iOS 报 ERR_PASSKEY_REQUEST_FAILED(1004)。`plugins/withAssetStatements` 写入相关 asset statements。Android 侧 `DeviceInfo.hasGms()` 依赖 R8 proguard keep（`extraProguardRules`），删了会把支持设备误导向 PassKeyUnsupported 页。
- **验证码**：Geetest 与阿里云验证码各有独立原生 WebView 协议（captcha 组件自带 onMessage/injectJavaScript，不走覆盖层 WebView）。`EXPO_PUBLIC_GEETEST_CAPTCHA_ID` 在 eas.json/app.config 有配置。
- **401 处理**：axios 响应拦截器统一处理，401 → `handleResponseError`，拒绝对象带 `isUnauthorized: true`。

## 雷区

1. 认证/安全代码高敏感：**不删只加**，改登录/注册/验证码流程前先确认 legacy 副本（如 code-info.jsx 与 VerificationCode 关系）。
2. `GeetestCaptcha.jsx`/`geetest.js` 目前零引用（疑似遗留），但 app.config 仍保留其 env 配置——判定死代码要人工确认后再动。
3. passkey 域名在 `getPasskeyDomain()` 与 `withAssetStatements` 两处都要同步改。
4. token 存 AsyncStorage 键名 `token`、语言键 `language`（JSON，含 `id`/`title`），改键名会破坏持久化登录态与 i18n 头。
5. 请求头 `my-stonks-lang` 由拦截器注入；语言切换后 WebView 靠 `syncLanguage` 热更，不是重新加载。
6. 登录后注意 `ContractWsV2Bootstrap` 会补拉白名单（`resetSession` 不清空），不要假设登录即清空 WS 状态。
