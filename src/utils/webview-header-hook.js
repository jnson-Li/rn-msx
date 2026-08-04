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
export function buildWebViewHeaderHookScript(headers = {}) {
    const safeHeaders = JSON.stringify(headers)
    return `
(function () {
  if (window.__MSX_HEADER_HOOK_INSTALLED__) return;
  window.__MSX_HEADER_HOOK_INSTALLED__ = true;

  var HEADERS = ${safeHeaders};
  window.__MSX_HEADERS__ = HEADERS;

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
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    if (name) this.__msxHeaderKeys[String(name).toLowerCase()] = true;
    return origSetRequestHeader.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    var xhr = this;
    Object.keys(HEADERS).forEach(function (key) {
      // 逐个 try：某个头的值非法（如 User-Agent 这类 forbidden header）不能连累后面的
      // my-stonks-device-id，缺它会被正式环境 Cloudflare 拦成 403。
      try {
        if (!xhr.__msxHeaderKeys || !xhr.__msxHeaderKeys[String(key).toLowerCase()]) {
          origSetRequestHeader.call(xhr, key, HEADERS[key]);
        }
      } catch (e) {}
    });
    return origSend.apply(this, arguments);
  };
})();
`
}
