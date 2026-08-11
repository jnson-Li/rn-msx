# MSX Exchange App — Architecture

React Native hybrid app (Expo SDK 55, RN 0.83.4, React 19). Most screens are H5 pages rendered in WebViews; a growing set of core flows (trade, market, wallet, auth) are native RN screens. This doc was compiled from code-level investigation; line numbers refer to the state at investigation time.

## 1. App shell & bootstraps

```
index.js → App.js
Provider (Redux) → PersistGate → bootstraps → SafeAreaProvider → GestureHandlerRootView
  → GluestackUIProvider → WebViewProvider → ModalStackProvider → AppVersionGateProvider
  → WebViewSync (theme/lang → H5 sync, renders null) + RootRouter
```

Provider order matters (see infra-agent). Bootstraps mounted in `App.js`:

- `RegionCountryBootstrap` — [REGION-RWA-FILTER], safe to remove
- `ContractWsV2Bootstrap` — re-fetches contract WS v2 whitelist on start / foreground / login (TTL-cached; survives `resetSession`)
- `MiniTickerBootstrap` — all-market mini ticker WS stream
- `ServerClockBootstrap` — server time base for countdowns

## 2. Hybrid WebView layer

Two unrelated WebView systems exist:

### 2.1 Always-mounted overlay (the preload system) — `src/views/webview/`

- `WebViewProvider` renders exactly **one** `<WebView>` (absolute, `zIndex:999`, hidden off-screen). It wraps the whole navigation tree, so `webviewControl` stays alive across routes.
- `webSources` defines two keys: `xcard` → `${webApi}#xcard`, `globalTransfer` → `${webApi}#global-transfer`. Default `webKey='xcard'` (wallet H5).
- Preload gate: `shouldLoadWebView = Boolean(webApi) && token !== null`. Once ready, the wallet page loads immediately while hidden → "instant open".
- Switching `webKey` **remounts** the WebView (`key="webview-${webKey}-${webApi}-${auth|guest}-${customWebUri}"`). Re-entering the same URL uses `injectJavaScript(window.location.replace(uri))` instead to avoid a white flash. Never add token/theme to the key — those are hot-updated.
- `webviewControl.*` (defined in `WebViewProvider.jsx`, real impl swapped in via effect): `show/hide/reload/goBack/canGoBack/setAppearanceTheme/setTabBarHeight/setInsetsTop/setInseTsBottom/setWebPath/setWebUri/preload`. `reload`/`preload` have no callers.

### 2.2 Bridge protocol

Native → H5:
- Load-time injection (`inject.js`): `window.token` + `localStorage[token/theme/user-agent/language]`, `window.APP_ENV='expo'`, `window.APP_EMBED_ENTRY`, `APP_TOKEN_CHANGE` / `APP_THEME_CHANGE` / `APP_LANGUAGE_CHANGE` CustomEvents, and `send('INJECTION_COMPLETE')` handshake → `WebViewManager.markReady()` → flushes queued `injectJavaScript` calls.
- Runtime hot-update (`sync.js`): `syncToken/syncTheme/syncLanguage` (localStorage + CustomEvent), `syncWebViewInsets` (CSS vars `--rn-safe-area-inset-top/bottom`, `--rn-webview-layout-bottom` — a contract, don't rename), `syncReload` (fires `APP_RELOAD_CHANGE` + echoes a `{type:'RELOAD'}` message native ignores).
- Header hook (`utils/webview-header-hook.js`): production only — sets `window.__MSX_HEADERS__` and patches `fetch`/`XHR` to add `my-stonks-*` headers to every H5 request.

H5 → Native: JSON envelope `{type, payload}` via `ReactNativeWebView.postMessage`. Handled in `WebViewProvider.handleWebViewMessage`:
- `cryptoSpot`/`spot`/`rwaContract`/`cryptoContract` → switch trade tab
- `NAVIGATE` → `emitter.emit('NAVIGATE', payload)`; `GO_BACK` → webview back or `emitter.emit('GO_BACK')`
- `OPEN_EXTERNAL_BROWSER` → `Linking.openURL`; `SAVE_IMAGE` → base64 → photo library; everything else → ignored

### 2.3 Bus events (`src/utils/bus.js`, mitt singleton)

Active cross-layer events: `NAVIGATE`, `GO_BACK`. Domain events: `DEALS_DONE`, `kline`, `MESSAGE_CENTER_CLEAN`, `MESSAGE_CENTER_MESSAGE_READ`. **Dead subscriptions (no publisher):** `WALLET_H5_TAB_BAR` (native tab-bar hide), `logOut`, `OPEN_RWA_SEARCH`. Restoring any of these requires adding the publisher side, not just the subscriber.

### 2.4 Independent WebViews (not the overlay)

`ExternalWebPage`, `GameWebView`, `TradingViewWebView`, `AliyunCaptcha`/`GeetestCaptcha` — each has its own instance and message protocol; none use `webviewControl`.

## 3. Network layer

- Single axios instance in `src/api/request.js`. Response envelope `{code, msg, data}` is unwrapped to `{data, extra:{code,msg}}`; HTTP/business 401 → `handleResponseError` + reject `{isUnauthorized:true}`. `PendingQueen` tracks in-flight requests.
- **Domain selector** `src/api/api-domain-selector.ts`: production probes a mirror pool (`PRODUCTION_WEBVIEW_DOMAIN_POOL`) via `/api/v1/base/inspect`, picks the fastest, caches 5h in AsyncStorage; after 3 consecutive timeouts it re-probes. All other variants just use `EXPO_PUBLIC_VITE_API_PATH`. Never hardcode an API base URL — WebSocket URLs also derive from it (`getActiveKlineWebSocketURL` = `/api/v1/ws/kline`, `getActiveContractV2WebSocketURL` = `/api/v1/futures/ws`).

## 4. State

Redux Toolkit + redux-persist (`src/store/index.ts`), 14 slices, persist whitelist: `user, favorite, pendingAction, appFlags, contract`. `app/resetSession` rebuilds state but preserves user prefs (theme/language/biometrics/etc.) and the `contractWsV2` whitelist. `serializableCheck: false`.

## 5. Trading domain (native)

```
BottomTabs 「合约」tab → src/views/trade/index.jsx (TradePage)   [NOT views/contract/index.jsx]
→ TradePageShell → mode view: spot | rwa-contract | crypto-contract | crypto-spot
→ SharedContractPortfolioBottom (merged positions)
```

- Order form state machine: `useContractOrderForm` → `ContractOrderPanel` → `TradeContractSubmitDialog` → `createStockContractOrder(data, {isV2})`. The `isV2` flag comes from `useContractWsVersion` (whitelist) and switches the REST path `/api/v1/futures/...` vs `/api/v1/co/...` — same body.
- Close: `ContractPortfolioSection` (close / cancel / one-click-close) → `ContractClosePositionDialog` / `ContractOneClickCloseConfirmDialog` → `createStockContractOrder` with `feeDeduction` (spot 25% / contract 10%).
- Realtime: `TradeRealtimeScope` gates the providers; cryptoSpot mode is excluded. WS v2 (`contractV2SocketGateway`) subscribes `{symbol}@ticker|kline|order_book_update|book_ticker|markPrice` + `!miniTicker@arr@3000ms`; v1 (`socketservice.js`) is the legacy channel.
- KLine (`src/views/KLine/index.tsx`): three history-API branches, realtime bucket-merge semantics (`changeLast` — high monotonic, low monotonic, vol=max; new bucket → append; stale → drop). `config/index.ts` disables the 1y period.
- `rn-kline` is a git fork (`jnson-Li/rn-kline#v3.0.1-msx.11`) + a 72KB patch (`patches/rn-kline+3.0.1.patch`, 23 native files) applied by patch-package — bumping it requires regenerating the patch.

## 6. Legacy code inventory

Rule of thumb: **`_v1`/`copy` suffixes do not mean dead code** — verify with grep import chains. Notable counterexample: `src/assets/icon/ipo/ErrorIcon_v1.jsx` / `SuccessIcon_v1.jsx` are active.

Confirmed dead (0 imports):
- `views/accont/index_v1.jsx`, `components/PortfolioScreen_v1.jsx`
- `views/wallet/index_v2.jsx` (contains a syntax error; active wallet is `index.jsx` → `components/WalletH5Page.jsx`)
- `views/contract/components/ContractAdjustMarginDialog_v1.jsx`, `MyPosition_v1.jsx`, `ContractTabsContent copy.jsx`
- `components/Toptabs copy.jsx`, `components/StepSelector copy.jsx`
- `features/trade/shared/components/TradePageShell copy.jsx`
- `views/stonks100-details-v2/components/ShareModal copy.jsx`
- `views/home/HomePage.jsx`, `components/HomeHeadOld.jsx`
- `views/webview/index.jsx` (entirely commented out)
- `utils/pubsub.js`
- `plugins/withAndroidNavigationBarEnforceContrast.js` (superseded by `expo-navigation-bar`)

Partially dead — **do not delete whole directory**:
- `views/contract/`: page-level `index.jsx`/`contract-details.jsx` are dead (bottom tab uses TradePage), but `utils/` (calculateActualMargin/calculatePositionPnL) and `ContractDialogV2.jsx` are still imported.

Needs human confirmation before cleanup:
- `views/contract/testcomponents.jsx` (registered route `TestComponents`, no production entry; sole importer of `views/tradingview/`)
- `views/tradingview/` + `plugins/withTradingView.js` (unregistered)
- `components/GeetestCaptcha.jsx`, `utils/geetest.js` (0 imports, but `EXPO_PUBLIC_GEETEST_CAPTCHA_ID` still configured)
- `assets/fonts/TestMartinaPlantijn-Bold.otf` (no loader)

Deletion direction must be one-way: delete only files with 0 references, re-grep after each deletion to catch second-order breakage.
