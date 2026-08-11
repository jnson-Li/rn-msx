# Agent 使用指南（第三层：实现流程模板）

本仓库有 6 个常驻 subagent（`.opencode/agent/*.md`），由主会话通过 Task 工具按域派发。通用约定见 `AGENTS.md`，架构详见 `docs/architecture.md`。

## 派发规则

| 需求域 | agent | 说明 |
|---|---|---|
| 合约/现货/加密交易、下单平仓、K线 | `trading-agent` | 底 tab「合约」= TradePage |
| 行情列表、自选、排行、倒计时 | `market-agent` | MiniTickerBootstrap / server-clock |
| 钱包、账户资产、充值提现、卡片、速汇 | `wallet-agent` | WalletH5Page 预加载核心 |
| 登录注册、passkey、安全中心、个人中心 | `account-auth-agent` | 认证敏感，改动先读全链路 |
| 新闻、公告、消息中心、首页、运营页 | `content-agent` | 富文本 + H5 活动页 |
| 导航、store、axios、WebView 桥、构建 | `infra-agent` | 跨域底层，改动影响全 App |

## 垂直切片流程（tracer-bullet）

收到功能需求后：

1. **拆切片**：每个切片是一条能独立验证的竖线——UI → store slice → API → WS（如需要）一次打通。不做一次性大 PR。
2. **确定归属**：按上表选主 agent。跨域需求派 1 个主 agent + 给它边界说明（哪些文件是另一个域的，改动时只碰自己域内的）。
3. **派发任务**（Task 工具，`subagent_type` 填对应 agent）：
   - 明确范围（目录/文件）、目标、验收方式
   - 要求它先引用 AGENTS.md 的通用约定 + 自己 agent 文件里的雷区
4. **验证**：仓库无测试框架——验证靠 `npx tsc --noEmit`（若装 typescript）、`yarn doctor`、真机/模拟器跑通该切片。不要发明不存在的测试命令。
5. **回归红线**：
   - 改 WebView 层：别动 provider 挂载位置、WebView `key` 组合、`shouldLoadWebView` 门控、INJECTION_COMPLETE 握手
   - 改交易域：`isV2` 必须来自 `useContractWsVersion`；K 线桶合并语义三页面共用
   - 改构建：`buildNumber` 递增；改插件后重跑 prebuild
   - 删代码：只删 grep 引用数为 0 的文件，删后复跑 grep

## 常见任务样例

```
功能：合约页加「XX」按钮 → 建议
切片 1：trading-agent 加 UI + 表单状态
切片 2：trading-agent 接 api/contract.js 下单接口
切片 3：infra-agent 确认 WS 是否需要新增 stream
```
