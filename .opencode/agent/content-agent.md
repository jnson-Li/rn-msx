---
description: 内容/资讯/运营域专家（新闻、公告、消息中心、首页、总览、IPO、活动页、广告）。涉及 views/news、views/announcement、views/message-center、views/home、views/overview、views/ipo-record、views/web-activity、views/web-game、views/advertisement、api/message-center.js、api/news.js、api/announcement.js、api/ipo.js 的任务优先派发给此 agent。
mode: subagent
---

# Content Agent

内容/资讯/运营域常驻专家。通用约定见 AGENTS.md，此处只列领域特有上下文。

## 负责目录

- `src/views/news/`、`src/views/announcement/`、`src/views/message-center/`、`src/views/home/`、`src/views/overview/`、`src/views/ipo-record/`、`src/views/web-activity/`、`src/views/web-game/`、`src/views/advertisement/`
- `src/api/message-center.js`、`src/api/news.js`、`src/api/announcement.js`、`src/api/ipo.js`
- `src/views/stonks100-details(-v2)/` 中的资讯/公告区块（如有）

## 关键上下文

- **消息中心事件链**（mitt emitter，见 `utils/bus.js`）：
  - `MESSAGE_CENTER_CLEAN`：router-defintions.js:677（头部清空按钮）→ message-center/index.jsx:38（"全部已读"确认框）
  - `MESSAGE_CENTER_MESSAGE_READ`：MessageDetail.jsx:208（读详情）→ index.jsx:102、ClassifyMessageList.jsx:175（刷新未读角标）
  - 改消息中心时先查这两条链是否仍成立。
- **死订阅**：`OPEN_RWA_SEARCH`（stonks100/spot-details 的 Transaction 订阅但无发布方）——要恢复打开搜索列表功能须补发布方。
- **home 混合**：`views/home/` 目录入口是 `index.jsx`；`HomePage.jsx` + `HomeHeadOld.jsx` 是死代码（0 import），删代码时别误删 `index.jsx`/`HomeHead.jsx` 活跃版。
- **H5 活动页**：`web-activity` 内部 H5 链接走覆盖层 WebView（`setWebUri` + `show()` + `syncReload()`），`WebActivityPage` 对 benefit-center 强制深色（`setAppearanceTheme`）。外部链接走独立 `ExternalWebPage`，不走覆盖层。
- **IPO**：`ErrorIcon_v1.jsx` / `SuccessIcon_v1.jsx` **带 `_v1` 但活跃**（subscribeDetailStatus/redeemDetailStatus 引用）——`_v1` 后缀 ≠ 死代码，判定看 grep。

## 雷区

1. 内容页富文本多，渲染走 `react-native-render-html`（`utils/renderHtmlStyles.js`），改样式先读该文件。
2. `web-activity`/`web-game` 与 H5 交互多，改动要确认消息协议（envelope `{type,payload}`）不被破坏。
3. 广告/运营位外链在正式环境要过 WAF 域名（`PRODUCTION_WEBVIEW_DOMAIN_POOL`），别把测试域名带进生产跳转。
4. banner/公告的缓存与 `appVersion`/`sys-config` 相关，运营位更新有时效，测试时注意缓存。
5. 删死代码前确认不是"死文件唯一引用方"（如 `testcomponents.jsx` 是 `tradingview/` 目录唯一引用方）。
