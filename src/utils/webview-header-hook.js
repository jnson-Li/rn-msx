import { getDeviceInfo } from '@/utils/device-info'

/** WebView 首屏 + H5 内 fetch/XHR 共用的设备头 */
export function getWebViewHeaders() {
    return {
        ...getDeviceInfo(),
    }
}

/**
 * 在 H5 页面加载前注入，hook fetch / XMLHttpRequest，
 * 使页面内 API 请求也带上 my-stonks-* 等自定义头（首屏 source.headers 不会自动带到后续请求）。
 */
export function buildWebViewHeaderHookScript(headers = {}, allowedHosts = []) {
    // User-Agent 由 WebView userAgent 属性设置；XHR/fetch 禁止改写，注入会抛错并导致其余头丢失
    const { 'User-Agent': _userAgent, ...hookHeaders } = headers
    const safeHeaders = JSON.stringify(hookHeaders)
    const safeAllowedHosts = JSON.stringify((allowedHosts || []).filter(Boolean))
    return `
(function () {
  if (window.__MSX_HEADER_HOOK_INSTALLED__) return;
  window.__MSX_HEADER_HOOK_INSTALLED__ = true;

  var HEADERS = ${safeHeaders};
  var ALLOWED_HOSTS = ${safeAllowedHosts};
  window.__MSX_HEADERS__ = HEADERS;

  function isFirstPartyRequest(input) {
    if (!ALLOWED_HOSTS.length) return false;
    try {
      var href = typeof input === 'string' ? input : (input && input.url);
      var host = new URL(href, location.href).hostname.toLowerCase();
      for (var i = 0; i < ALLOWED_HOSTS.length; i++) {
        var allowedHost = String(ALLOWED_HOSTS[i] || '').toLowerCase();
        if (!allowedHost) continue;
        if (host === allowedHost || host.slice(-(allowedHost.length + 1)) === '.' + allowedHost) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function mergeRecord(base, extra) {
    var merged = {};
    if (base && typeof base === 'object') {
      Object.keys(base).forEach(function (k) {
        merged[k] = base[k];
      });
    }
    Object.keys(extra).forEach(function (k) {
      if (merged[k] == null || merged[k] === '') {
        merged[k] = extra[k];
      }
    });
    return merged;
  }

  function mergeFetchHeaders(initHeaders) {
    if (initHeaders instanceof Headers) {
      var record = {};
      initHeaders.forEach(function (value, key) {
        record[key] = value;
      });
      return mergeRecord(record, HEADERS);
    }
    if (Array.isArray(initHeaders)) {
      var arrayRecord = {};
      initHeaders.forEach(function (pair) {
        if (pair && pair.length >= 2) arrayRecord[pair[0]] = pair[1];
      });
      return mergeRecord(arrayRecord, HEADERS);
    }
    return mergeRecord(initHeaders, HEADERS);
  }

  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      if (!isFirstPartyRequest(input)) {
        return origFetch.call(this, input, init);
      }
      init = init || {};
      init.headers = mergeFetchHeaders(init.headers);
      return origFetch.call(this, input, init);
    };
  }

  var origOpen = XMLHttpRequest.prototype.open;
  var origSend = XMLHttpRequest.prototype.send;
  var origSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;

  XMLHttpRequest.prototype.open = function () {
    this.__msxHeaderKeys = Object.create(null);
    this.__msxHookUrl = arguments[1];
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    if (name) this.__msxHeaderKeys[String(name).toLowerCase()] = true;
    return origSetRequestHeader.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    if (!isFirstPartyRequest(this.__msxHookUrl)) {
      return origSend.apply(this, arguments);
    }
    Object.keys(HEADERS).forEach(function (key) {
      if (this.__msxHeaderKeys[String(key).toLowerCase()]) return;
      try {
        origSetRequestHeader.call(this, key, HEADERS[key]);
      } catch (e) {}
    }, this);
    return origSend.apply(this, arguments);
  };
})();
`
}
