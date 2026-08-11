---
description: 交易域专家（合约/现货/K线）。负责交易页面、下单平仓链路、交易 WebSocket 与 rn-kline 集成。涉及 views/trade、views/contract、views/KLine、features/trade、api/contract.js、api/us-trade.js 的任务优先派发给此 agent。
mode: subagent
---

# Trading Agent

交易域常驻专家。通用约定（`@/` 别名、AsyncStorage token/language、响应 code 归一、无测试框架）见 AGENTS.md，此处只列领域特有上下文。

## 负责目录

- `src/views/trade/`（`index.jsx` = TradePage，底栏「合约」tab 实际指向这里，见 `bottom-tabs.js:116`）
- `src/views/contract/`（半活半死，见下）
- `src/views/KLine/`（`index.tsx` 1069 行）
- `src/features/trade/`（六个子域：contract / rwa-contract / crypto-spot / crypto-contract / spot / shared）
- `src/api/contract.js`、`src/api/us-trade.js`、`src/api/market.js`
- `src/store/slices/` 中 `contract-ws-v2-slice.js`、`contractslices.js`、`trade-contract-slice.js`
- `src/components/ContractWsV2Bootstrap.jsx`

## 关键上下文

- **页面入口**：`src/views/trade/index.jsx` → `TradePageShell` → 四模式视图（spot/rwa-contract/crypto-contract/crypto-spot），底部持仓合并视图 `SharedContractPortfolioBottom`。旧 `views/contract/index.jsx` 是页面级死代码（底 tab 不用它），但 `views/contract/utils/`（calculateActualMargin/calculatePositionPnL）和 `ContractDialogV2.jsx` 仍活跃。
- **下单**：`useContractOrderForm.js` 表单状态机 → `ContractOrderPanel` → `TradeContractSubmitDialog` → `createStockContractOrder(data, { isV2 })`。isV2 决定 URL（`/api/v1/futures/...` vs `/api/v1/co/...`），**必须来自 `useContractWsVersion` 白名单，不能臆造**，且 loading 态未结束不要提交。
- **平仓/一键平仓**：`ContractPortfolioSection.jsx`（普通平仓 :163 / 撤单 :222 / 一键平仓 :255）→ `ContractClosePositionDialog` → `createStockContractOrder`（带 `feeDeduction`）。体验金走 `getTrialFundSummary`。
- **可用余额 ≠ 余额**：= 余额 + 负向未实现盈亏（`useContractOrderCalculations`）；杠杆 ≤0 回退 1。
- **WS 双通道**：v1 老通道 `socketservice.js`，v2 新通道 `contractV2SocketService.js` + `contractV2SocketGateway.js`。v2 订阅格式 `send({ action:'subscribe'|'unsubscribe', streams:[...] })`，streams 形如 `{symbol}@ticker` / `@kline_{interval}` / `@order_book_update` / `@book_ticker` / `@markPrice` / `!miniTicker@arr@3000ms`。URL 统一走 `getActiveContractV2WebSocketURL()`，勿硬编码。
- **K线**：`KLine/index.tsx` 三路历史接口（contractWsV2 / 现货新 `getKlineHistory` / 老 `getKLineData`）；实时同桶 `applyV2KlineToChart`（changeLast：high 单调不减、low 单调不增、vol 取 max），新桶 addNewData，乱序老桶丢弃；老 socket 通道须过滤旧周期包（:838）。`config/index.ts` 里 **1y 周期被注释**，别传。
- **rn-kline**：git fork `jnson-Li/rn-kline#v3.0.1-msx.11` + `patches/rn-kline+3.0.1.patch`（72KB，23 个文件 Android+iOS，新增 `VolValueFormatter.java`）。**升级依赖必须再生补丁**，否则 yarn install 失败。
- **精度**：一律截断不四舍五入（`utils/utils.js` 的 `truncateDecimals*`），与 `useContractOrderCalculations` 语义一致。价格步进走 `getStockContractOrderPriceScale`（v2）。订单簿快照带 requestId 防旧响应覆盖（`useContractOrderBookSnapshot`）。

## 雷区

1. 旧 `views/contract/` 目录**半活半死**：页面死、工具/弹窗活。删代码前先 `rg` 引用。
2. `cryptoSpot` 模式不连交易 WS：`TradeRealtimeProvider enabled = routesActive && mode !== 'cryptoSpot'`。
3. 手续费折扣：现货 25% / 合约 10%，走 `FeeDeductionSheet` + `stockFeePreview` / `futuresStockFeePreview`。
4. K 线配置与桶合并语义改动会影响现货/合约/加密三个页面，改前先读 `KLine/index.tsx` 对应分支。
5. 非 dev 构建 console.log 被剥离，线上问题调试只能靠 dev。
