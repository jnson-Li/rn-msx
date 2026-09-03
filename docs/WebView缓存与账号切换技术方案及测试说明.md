# WebView 缓存与账号切换技术方案及测试说明

## 1. 背景与目标

当前 `fix/webview_black` 分支相对 `main` 主要处理以下问题：

- iPhone 进入钱包或首页 Pre-IPO（上市前项目）/活动页时偶发黑屏、空白；
- 切换账号后活动页、钱包仍显示旧账号状态；
- App 更新后 WebView 继续复用旧 H5 资源或业务缓存。

目标是保证 WebView 在账号变化、页面重建、App 更新和 WKWebView 内容进程异常后，能够使用正确账号和最新页面状态。

## 2. WebView 复用范围

`App.js` 全局挂载 `WebViewProvider`（全局 WebView 容器），内部只有一个常驻 WebView，通过 `webKey` 和自定义 URL 复用：

| 业务场景                               | 调用方式                       | 是否使用常驻 WebView |
| -------------------------------------- | ------------------------------ | -------------------- |
| 钱包 Tab                               | `setWebPath('xcard')`          | 是                   |
| 全球速汇                               | `setWebPath('globalTransfer')` | 是                   |
| 首页 Pre-IPO（上市前项目）/活动页      | `setWebUri(webUrl)`            | 是                   |
| 其他 `WebActivityPage`（活动 H5 页面） | `setWebUri(webUrl)`            | 是                   |

以下页面是独立 WebView，不直接复用 `WebViewProvider`：

- `ExternalWebPage`（外部网页页面）
- `TradingViewWebView`（TradingView 行情图表）
- `GameWebView`（游戏页面）
- 极验、阿里云验证码页面
- `wallet/index_v2.jsx`（旧钱包页面）

## 3. 技术方案

### 3.1 使用用户 `id` 作为 WebView key

文件：`src/views/webview/WebViewProvider.jsx`

```js
const userInfo = useSelector((state) => state.user.userInfo)
const accountKey = String(
    isLoggedIn
        ? userInfo?.id ?? ''
        : 'guest',
).trim()
```

WebView key 加入 `accountKey`：

```js
key={`webview-${webKey}-${webApi}-${token ? 'auth' : 'guest'}-${accountKey}-${webKey === CUSTOM_WEBVIEW_KEY ? customWebUri : 'base'}`}
```

账号 `id` 发生变化时，旧 WebView 会被销毁，新 WebView 重新加载，避免复用旧账号的 React 内存状态、请求上下文和页面状态。

不使用 token 作为 key，避免 token 刷新造成 WebView 频繁重建。

### 3.1.1 加入账号 id 前后打开同一页面的差异

未加入账号 `id` 时：

- 同一个 `webKey` 和 URL 会生成相同的 key；
- React 会继续复用原来的 WebView 实例；
- 页面内存状态、未完成请求以及 H5 业务状态可能继续存在；
- `syncToken` 只更新 token，不能保证清理旧账号的页面状态。

加入账号 `id` 后：

- 同一个账号重新打开同一页面：`id` 不变，key 不变，仍然复用 WebView，保留正常的加载性能和 HTTP cache；
- 切换账号后重新打开同一页面：`id` 变化，key 变化，旧 WebView 被销毁并创建新 WebView，避免沿用旧账号的内存状态、请求上下文和页面状态；
- App 重启但账号未变化：`id` 机制本身不会因为重启主动清理持久化 storage，页面继续复用已有 WebView 状态；
- 仅切换页面 URL 或 `webKey`：原有页面维度的重挂载逻辑仍然生效，账号 `id` 只是额外增加账号隔离维度。

### 3.2 storage 策略

共享钱包、活动页和独立外链 WebView 均不由 App 主动清理 `localStorage` 或 `sessionStorage`。账号隔离由共享 WebView 的 `userInfo.id` key 和 H5 的 token/接口数据保证；只有 H5 明确提供账号相关 key 后，才考虑白名单删除，不执行整体清理。

### 3.3 App 启动时的 HTTP 缓存兜底

文件：`src/views/webview/WebViewProvider.jsx`

App 启动并完成 WebView 预加载后，使用当前 App `version + buildNumber` 与 AsyncStorage 中的记录比较。版本发生变化时，仅执行一次：

1. `WebView.clearCache(false)`，清理 WebView HTTP 资源缓存；
2. 写入当前版本标记；
3. reload WebView。

该操作不绑定钱包打开、页面跳转或账号切换，也不会清理 `localStorage`、`sessionStorage`、Cookie 或 IndexedDB。首次安装没有旧缓存时也会执行一次，之后同一版本不会重复执行。由于不同平台对 `clearCache(false)` 的磁盘缓存处理存在差异，该逻辑只是兜底，H5 仍需通过 `Cache-Control`、`ETag` 和 JS/CSS 资源 hash 保证版本更新。

### 3.4 WebView manager 生命周期

文件：

- `src/views/webview/WebViewManager.js`（WebView 生命周期管理器）
- `src/views/webview/WebViewProvider.jsx`（全局 WebView 容器）

以下情况会使旧 WebView 的 `ready` 状态失效：

- WebView 实例重新创建；
- 加载错误或 HTTP 错误；
- iOS `onContentProcessDidTerminate`；
- 主动 reload；
- 切换钱包、全球速汇或活动 URL。

后续注入会等待新 WebView 发出 `INJECTION_COMPLETE`，避免向失效的旧 ref 注入脚本。

### 3.5 内部活动页面缓存策略

文件：`src/views/external-web/components/ExternalWebPage.jsx`（外部网页页面）

页面显式设置 `cacheEnabled` 为 `true`，不执行 storage 清理。实际是否重新请求入口 HTML，由服务端 `Cache-Control`、`ETag` 等缓存响应头决定；JS/CSS/图片建议使用 hash 文件名和长期缓存。

## 4. 测试沟通

可直接同步给测试：

> 本次主要验证 WebView 在账号切换、App 重启、App 更新和 iOS WKWebView 进程异常后的状态隔离与恢复。请重点测试钱包 Tab（钱包标签页）、首页 Pre-IPO（上市前项目）/活动页、全球速汇和通过活动链接打开的 H5 页面。账号切换后不仅要确认 token 变化，还要检查余额、活动报名、申购状态等用户级数据不能显示旧账号内容。

> 同时回归第三方外链、TradingView（行情图表）、GameWebView（游戏页面）和验证码页面，确认独立 WebView 场景不受影响。

### 4.2 App 版本升级缓存验证

1. 使用旧版本打开任意 WebView 页面，产生资源缓存。
2. 安装新版本，确保 `version` 或 `buildNumber` 变化。
3. 启动 App，等待 WebView 预加载。
4. 检查日志是否出现“App 版本变化，已清理 WebView HTTP 缓存”。
5. 进入钱包、活动页和独立外链页面，确认正常加载。
6. 在同一版本再次重启 App，确认不会重复执行清理。

预期：缓存清理只在 App 启动阶段执行一次，不因打开页面或账号切换重复执行；WebView storage 和登录状态不受影响。

### 4.1 WebView 日志使用说明

该功能仅在 development 和 preview-dev 测试包中显示，正式 production 包不显示日志入口。

使用步骤：

1. 打开 App，进入钱包、全球速汇或活动 H5 页面。
2. 在页面右下角点击“WebView 日志”。
3. 先点击“清空日志”，再重新执行需要验证的操作，避免混入上一次测试记录。
4. 返回日志面板查看记录；必要时点击“复制”，将日志粘贴到缺陷单或发给开发。

重点关注以下日志：

- `网页存储状态变化`：版本升级时显示 `版本发生变化=true`、`HTTP缓存已清理=true`，同时 `本地存储已清理=false`、`会话存储已清理=false`；
- `App 版本变化，已清理 WebView HTTP 缓存`：表示版本变化时完成了一次 HTTP 资源缓存清理；
- `INJECTION_COMPLETE`：表示 RN 向 H5 的初始化脚本注入完成；
- `INJECTION_ERROR`：表示初始化脚本注入过程中出现异常；
- `onError`、`onHttpError`、`renderError`：用于定位网络、HTTP 或页面加载错误；
- `retry`：表示测试人员点击了重试；
- `external.onLoadStart`、`external.onLoadEnd`：用于确认活动链接页面的开始和结束加载。

日志中的 token、cookie、authorization 不会显示明文；账号标识只显示末 4 位。提交问题时请同时提供：测试环境、App buildNumber、页面链接或页面名称、操作步骤、预期与实际结果，以及复制出的完整日志。

## 5. 测试用例

### 5.1 钱包切换账号

1. 账号 A 登录并打开钱包。
2. 切换至账号 B。
3. 再次进入钱包。

预期：WebView key 中的账号 `id` 变化，页面重新加载，钱包余额和资产只显示账号 B 数据。

### 5.2 活动页切换账号

1. 账号 A 打开首页 Pre-IPO（上市前项目）或活动页。
2. 切换至账号 B。
3. 再次打开相同活动页。

预期：活动页面不保留账号 A 的报名、申购或登录状态。

### 5.3 杀死 App 后重启

1. 打开钱包或活动页后彻底杀死 App。
2. 重新打开并进入相同页面。

预期：页面正常加载，使用当前账号 token，不出现黑屏或旧账号数据。

### 5.4 App 更新

1. 使用旧版本打开钱包或活动页，产生页面缓存。
2. 安装 buildNumber 变化的新版本。
3. 再次打开页面。

预期：App 启动阶段最多执行一次 `clearCache(false)`，新版本 H5 通过 HTML 缓存校验和资源 hash 正常加载；WebView storage、token、主题和语言保留。

### 5.5 网络/WKWebView 异常恢复

1. 加载页面过程中断网，或将 App 切到后台后触发 WebKit 内容进程回收。
2. 返回页面或点击重试。

预期：显示加载失败或重试状态；恢复网络后可重新加载，不长期黑屏。

### 5.6 第三方页面回归

打开非内部域名页面、TradingView（行情图表）、GameWebView（游戏页面）和验证码页面。

预期：页面原有功能正常，不执行内部页面 storage 清理。

### 5.7 使用日志辅助提单

1. 点击“WebView 日志”并清空历史日志。
2. 重新执行一次可复现问题的完整操作流程。
3. 记录日志中是否出现版本缓存清理、`INJECTION_ERROR`、`onError` 或 `onHttpError`。
4. 点击“复制”，将日志和复现步骤一起提交。

预期：正常流程应出现 `INJECTION_COMPLETE`；版本变化时应看到一次 HTTP 缓存清理日志；异常场景应能看到加载错误或重试相关记录，且不应长期无日志后黑屏。

## 6. 影响面

### 直接影响

- 钱包 Tab；
- 全球速汇；
- 首页 Pre-IPO（上市前项目）/活动页；
- 所有通过 `WebActivityPage`（活动 H5 页面）打开的 H5；
- 内部活动域名的 HTTP cache 校验和 storage 初始化行为。

### 可能变化

- 账号 `id` 变化后会重新创建 WebView，首次显示可能增加一次加载时间；
- App 版本变化后在启动阶段最多执行一次 `clearCache(false)` 作为 HTTP 资源缓存兜底，不主动清理共享 WebView storage；静态资源仍通过 HTTP 缓存校验、ETag 和资源 hash 更新；
- 加载异常后会显示 loading/失败重试状态，不再长期空白；
- 静态资源继续使用 HTTP cache；资源是否更新依赖服务端 `Cache-Control/ETag` 和资源 hash 配置。

### 不直接影响

- 原生行情、交易、账户页面；
- TradingView（行情图表）、GameWebView（游戏页面）、验证码等独立 WebView；
- 服务端账号、订单和资产数据。

## 7. 风险与回滚

风险：

- WebView 是否挂载只由地址和 token 是否准备好决定，不依赖用户信息接口时序；账号 `id` 仅用于账号隔离标识；
- Cookie、IndexedDB 或服务端 session 由 H5 和服务端自行管理；
- `clearCache(false)` 会清理 App 内所有 WebView 的资源缓存，版本升级时可能增加首次加载时间和流量；
- 如果 H5 入口 HTML 未配置缓存校验，可能继续使用旧 HTML，需要服务端配置 `no-cache/ETag`。

回滚顺序：

1. 移除 WebView key 中的 `accountKey`；
2. 最后回滚 `WebViewManager`（WebView 生命周期管理器）的 ready 失效处理。

说明：`cacheEnabled={false}` 或 Android `LOAD_NO_CACHE` 属于临时绕过缓存的替代配置，不属于本次改动的回滚步骤。由于 WebView 原本默认启用缓存，设置为 `false` 会改变原有缓存行为，只有在需要定位或规避静态资源缓存问题时才考虑单独使用。

## 8. 当前验证结果

- Prettier 格式检查通过；
- Babel JavaScript/JSX 解析通过；
- `git diff --check` 通过；
- 当前项目未配置 Jest 单测脚本，需使用 iOS 真机/模拟器和 Android 真机做页面回归。
