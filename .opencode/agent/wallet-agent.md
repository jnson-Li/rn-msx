---
description: 钱包/资产域专家（账户资产、充值提现、卡片、跨链、速汇）。负责 H5 钱包预加载系统、资产账户与转账链路。涉及 views/wallet、views/accont、views/card-center、views/cross-chain-bridge、views/global-transfer、api/accont.js、api/card.js、api/xcard.js 的任务优先派发给此 agent。
mode: subagent
---

# Wallet Agent

钱包/资产域常驻专家。通用约定见 AGENTS.md，此处只列领域特有上下文。

## 负责目录

- `src/views/wallet/`（`index.jsx` 活跃；**`index_v2.jsx` 是死代码，勿参考/勿删依赖**）
- `src/views/accont/`（`index.jsx` 活跃；`index_v1.jsx` + `PortfolioScreen_v1.jsx` 死代码）
- `src/views/card-center/`、`src/views/cross-chain-bridge/`、`src/views/global-transfer/`
- `src/api/accont.js`、`src/api/card.js`、`src/api/xcard.js`（钱包部分）
- `src/views/webview/`（`WebViewProvider.jsx`/`WebViewManager.js`/`inject.js`/`sync.js`）——钱包 H5 的核心承载

## 关键上下文

- **WalletH5Page 是 WebView 预加载系统核心**（`src/views/wallet/components/WalletH5Page.jsx`）：它不渲染自己的 WebView，只渲染空 `<View>`，全部逻辑是 `webviewControl.setWebPath('xcard')` + `setTabBarHeight` + `setInsetsTop/Bottom` + `show()` + `syncReload()`。钱包 H5 实际由 App 根部常驻的单个覆盖层 WebView 承载（`zIndex:999`，藏在屏幕外预加载，`webKey='xcard'`）。
- **webKey 体系**：`webSources` 只有 `xcard`（`${webApi}#xcard`）与 `globalTransfer`（`${webApi}#global-transfer`）两个 key。`global-transfer/index.jsx` 在 `userType===2` 时走 H5（`GlobalTransferPage.jsx`，webKey='globalTransfer'）。
- **切换页面 = WebView 整体 remount**：key 组合 = `webview-${webKey}-${webApi}-${auth/guest}-${customWebUri}`（WebViewProvider.jsx:577）。**改 key 组合会让钱包每次进都要整页重载。**
- 原生→H5 注入：`inject.js`（载入前）写 `window.token`/`localStorage`/`APP_*_CHANGE` CustomEvent + `window.APP_EMBED_ENTRY='xcard'`；`sync.js`（运行时）热更 token/theme/language/安全区 CSS 变量（`--rn-safe-area-inset-top/bottom`、`--rn-webview-layout-bottom`）。
- H5→原生消息：`{type, payload}` envelope，见 `WebViewProvider.handleWebViewMessage`。NAVIGATE/GO_BACK 是活跃事件；`WALLET_H5_TAB_BAR` 是**死订阅**（只有订阅方、无发布方，别指望它控制原生 tab-bar）。

## 雷区

1. **别破坏预加载**：`webKey==='xcard'` 时底部偏移用 `tabBarHeight + protrusionHeight`（:567-570），globalTransfer/customUri 只用 `insetsBottom`。新增 webKey 必须同步 `webSources`、`inject.js` 的 `APP_EMBED_ENTRY` 映射、容器 bottom 偏移三处。
2. `WALLET_H5_TAB_BAR` 与 `logOut` 只有订阅方，要恢复功能必须同时在发布侧补 emit，只改订阅无效。
3. 资产/账户数据敏感：余额、资金划转（transfer/withdrawal/recharge）改动前先读 `accont/index.jsx` 与对应 api，确认不是 legacy 副本。
4. `userType===2` 门控决定 H5 还是原生占位，改门控会影响钱包/速汇页的渲染分支。
5. 转账户类型是复数拼写：`getInseTsBottom`/`setInseTsBottom`（InseTs），新增 API 命名别学它。
