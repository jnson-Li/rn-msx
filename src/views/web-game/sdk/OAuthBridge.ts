/**
 * OAuthBridge
 *
 * 负责在 WebView 中注入 window.MSXBridge，将 H5 的 requestOAuth() 调用
 * 转发为 ReactNativeWebView.postMessage()，再由 onMessage 回传 App 原生处理。
 *
 * 使用方式：将 INJECT_SCRIPT 赋给 WebView 的 injectedJavaScriptBeforeContentLoaded。
 */

import type {
  BridgeMessage,
  OAuthSuccessResult,
  OAuthCancelResult,
  OAuthErrorResult,
  TransferAuthResult,
  TransferCancelResult,
  TransferErrorResult,
} from './types'

/**
 * 注入脚本：在 H5 页面加载前替换 window.MSXBridge
 * 将 requestOAuth / requestTransferAuth 调用转成 postMessage 发给 React Native
 */
export const INJECT_SCRIPT = `
(function() {
  if (window.__AppBridgeInjected) return;
  window.__AppBridgeInjected = true;

  var bridge = {
    requestOAuth: function(params) {
      if (!params || !params.appId) {
        console.warn('[MSXBridge] requestOAuth: appId is required');
        return;
      }
      console.log('[MSXBridge] requestOAuth postMessage', params);
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: 'requestOAuth', payload: params })
      );
    },
    requestTransferAuth: function(params) {
      if (!params || !params.type || !params.appId || !params.openId || !params.outOrderNo || !params.amount || !params.asset) {
        console.warn('[MSXBridge] requestTransferAuth: type, appId, openId, outOrderNo, amount and asset are required');
        return;
      }
      if (params.type !== 'deposit' && params.type !== 'withdraw') {
        console.warn('[MSXBridge] requestTransferAuth: type must be deposit or withdraw');
        return;
      }
      console.log('[MSXBridge] requestTransferAuth postMessage', params);
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: 'requestTransferAuth', payload: params })
      );
    }
  };

  window.MSXBridge = bridge;
  window.AppBridge = bridge;
  if (!window.bridge) {
    window.bridge = bridge;
  }

  console.log('[MSXBridge] Injected successfully');
})();
true;
`

export function makeSuccessScript(result: OAuthSuccessResult): string {
  const json = JSON.stringify(result)
  return `
(function() {
  if (typeof window.onOAuthSuccess === 'function') {
    window.onOAuthSuccess(${json});
  } else {
    window.dispatchEvent(new CustomEvent('oauthSuccess', { detail: ${json} }));
  }
})();
true;
`
}

export function makeCancelScript(result?: OAuthCancelResult): string {
  const json = JSON.stringify(result ?? {})
  return `
(function() {
  if (typeof window.onOAuthCancel === 'function') {
    window.onOAuthCancel(${json});
  } else {
    window.dispatchEvent(new CustomEvent('oauthCancel', { detail: ${json} }));
  }
})();
true;
`
}

export function makeErrorScript(result: OAuthErrorResult): string {
  const json = JSON.stringify(result)
  return `
(function() {
  if (typeof window.onOAuthError === 'function') {
    window.onOAuthError(${json});
  } else {
    window.dispatchEvent(new CustomEvent('oauthError', { detail: ${json} }));
  }
})();
true;
`
}

export function makeTransferSuccessScript(result: TransferAuthResult): string {
  const json = JSON.stringify(result)
  return `
(function() {
  if (typeof window.onTransferSuccess === 'function') {
    window.onTransferSuccess(${json});
  } else {
    window.dispatchEvent(new CustomEvent('transferSuccess', { detail: ${json} }));
  }
})();
true;
`
}

export function makeTransferCancelScript(result?: TransferCancelResult): string {
  const json = JSON.stringify(result ?? {})
  return `
(function() {
  if (typeof window.onTransferCancel === 'function') {
    window.onTransferCancel(${json});
  } else {
    window.dispatchEvent(new CustomEvent('transferCancel', { detail: ${json} }));
  }
})();
true;
`
}

export function makeTransferErrorScript(result: TransferErrorResult): string {
  const json = JSON.stringify(result)
  return `
(function() {
  if (typeof window.onTransferError === 'function') {
    window.onTransferError(${json});
  } else {
    window.dispatchEvent(new CustomEvent('transferError', { detail: ${json} }));
  }
})();
true;
`
}

/**
 * 解析 WebView onMessage 收到的原始数据
 * 只处理已知消息类型，未知消息返回 null
 */
export function parseBridgeMessage(raw: string): BridgeMessage | null {
  try {
    const msg = JSON.parse(raw)
    if (msg?.type === 'requestOAuth' && msg.payload?.appId) {
      return msg as BridgeMessage
    }
    if (
      msg?.type === 'requestTransferAuth' &&
      msg.payload?.type &&
      msg.payload?.appId &&
      msg.payload?.openId &&
      msg.payload?.outOrderNo &&
      msg.payload?.amount &&
      msg.payload?.asset
    ) {
      return msg as BridgeMessage
    }
    return null
  } catch {
    return null
  }
}
