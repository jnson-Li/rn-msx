---
description: 基础设施专家（导航、状态、网络、WebView 桥、构建配置、原生插件）。跨域/底层改动、构建 OTA、provider 顺序、axios/域名选择器、WebView 覆盖层、eas/app.config 的任务优先派发给此 agent。
mode: subagent
---

# Infra Agent

基础设施域常驻专家。改这里影响整个 App，改动前先读对应链路。通用约定见 AGENTS.md。

## 负责目录

- `src/navigation/`（`index.js`、`bottom-tabs.js`、`router-defintions.js`）
- `src/store/`（`index.ts` + 14 个 slices）、`src/theme/`、`src/layout/`
- `src/api/request.js` + `src/api/api-domain-selector.ts` + `src/api/pending-queen.js`
- `src/views/webview/`（`WebViewProvider.jsx` 720 行核心、`WebViewManager.js`、`inject.js`、`sync.js`、`WebViewSync.jsx`；`index.jsx` 整个是注释，勿恢复）
- `src/utils/`（i18n、easUpdate、bus、size-matters、intercom、device-info、logout）
- `App.js`、`eas.json`、`app.config.js`、`plugins/`、`patches/`、`update.sh`、`babel.config.js`、`metro.config.js`

## 关键上下文

- **Provider 顺序不可乱**（App.js）：Provider → PersistGate → RegionCountryBootstrap/ContractWsV2Bootstrap/ServerClockBootstrap/MiniTickerBootstrap → SafeAreaProvider → GestureHandlerRootView → GluestackUIProvider → WebViewProvider → ModalStackProvider → AppVersionGateProvider → WebViewSync + RootRouter。WebViewProvider 必须在导航树外层（常驻覆盖层 WebView 悬浮 `zIndex:999`）。
- **WebView key 组合**（WebViewProvider.jsx:577）：`webview-${webKey}-${webApi}-${auth/guest}-${customWebUri}`。**不要把 token/theme 加进 key**，否则登录/切主题整页重载；token 靠 `syncToken` 热更。`shouldLoadWebView = webApi && token !== null` 门控不能拆。
- **握手链**：H5 `INJECTION_COMPLETE → WebViewManager.markReady() → flush 注入队列`。拆了它，token/theme/insets 注入全部静默失效。`webviewControl.reload/preload` 与 `WebViewManager.postMessage` 目前**无调用方**，别假设生效。
- **运行时注入**：`sync.js` 提供 `syncToken/syncTheme/syncLanguage/syncWebViewInsets/syncReload`；`WebViewSync.jsx` 订阅 Redux theme/language 变化驱动。H5 安全区 CSS 变量名是契约：`--rn-safe-area-inset-top/bottom`、`--rn-webview-layout-bottom`。
- **axios**：单例 `src/api/request.js`，baseURL 运行时由 `api-domain-selector.ts` 决定（生产镜像池测速 + 5h 缓存 + 超时重选阈值 3）。响应 `{data, extra:{code,msg}}`，401 归一 reject。**勿硬编码 API 域名**，WS 地址也派生自同一选择器（`getActiveKlineWebSocketURL`/`getActiveContractV2WebSocketURL`）。
- **构建/OTA**：`eas.json` profiles 注入 `APP_VARIANT`+`APP_CONFIG_PROFILE`；`app.config.js` 派生 bundle id / EAS project。`runtimeVersion = ${version}-${buildNumber}-${variant}`，`package.json` buildNumber 每次构建/更新必须递增。`update.sh` 映射 env→分支，production 指向 main + store。
- **原生插件**：`plugins/` 中活跃的是 `withSumsub`、`withArm64Only`、`withMlkitDependenciesFix`、`withAssetStatements`；**`withAndroidNavigationBarEnforceContrast.js` 已被 `expo-navigation-bar`（app.config.js:274）替代**，勿再当活跃插件；`withTradingView.js` 未注册。改插件后重跑 prebuild（`yarn ios-pre-c`/`yarn android-dev`），`ios/`/`android/` 勿手改。
- **console 剥离**：`transform-remove-console` 在所有非 development 变体生效，正式包 console.log 不存在。
- **死代码/废弃**：`utils/pubsub.js` 零引用；`views/webview/index.jsx` 全注释；wallet `index_v2.jsx`、accont `index_v1.jsx` 死代码。

## 雷区

1. **Provider 顺序**与 WebViewProvider 挂载位置改动 = 全 App 静默失效（H5 壳页拿到 no-op 的 webviewControl）。
2. `goBack` 三重消费链：Android 硬件返回（navigation/index.js:204）→ iOS 边缘滑动（:129）→ H5 GO_BACK 消息 + 壳页 beforeRemove。底 tab 路由上 Android 返回被吞是现状，别"顺手修"。
3. 注入脚本是字符串模板：`$`/反引号/换行会破坏 IIFE；token/theme/language 一律 `JSON.stringify` 包裹。
4. `syncReload` 会回流一个 `{type:'RELOAD'}` 消息（落到 default 仅 log），以后加 case 别形成循环。
5. header hook 只在 `EXPO_PUBLIC_APP_VARIANT==='production'` 注入，dev/test 没有 `window.__MSX_HEADERS__`，调 dev 别依赖它。
6. Intercom key 已硬编码在 app.config，勿再引入 secret 配置；firebase.json 存在但未接线。
7. 版本组合 `version-buildNumber-variant` 重复会破坏 OTA，构建前必须递增 buildNumber。
8. 删死代码要单向：只删 grep 引用数为 0 的文件，删后复跑 grep 确认无第二层断链；`_v1` 后缀 ≠ 死代码（`ErrorIcon_v1.jsx` 就是活跃反例）。
