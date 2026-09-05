import { buildWebViewHeaderHookScript } from '@/utils/webview-header-hook'
import { isProductionApiEnv } from '@/api/api-domain-selector'

const defaultLanguage = { id: 'en', title: 'English' }
const isProductionEnv = isProductionApiEnv()

const FIRST_PARTY_HOSTS = [
    'x.msx.com',
    'msx.com',
    'www.msx.com',
    'app1.fdahuiugga2da9cc.com',
    'app1.skuyigbjda999adx.com',
    'app1.jkioujhgga8888kkox.com',
]

const addHost = (hosts, value) => {
    String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .forEach((item) => {
            try {
                const href = item.includes('://') ? item : `https://${item}`
                const host = new URL(href).host
                if (host) hosts.add(host)
            } catch {}
        })
}

export function collectFirstPartyHosts(webApi = '') {
    const hosts = new Set(FIRST_PARTY_HOSTS)
    addHost(hosts, webApi)
    addHost(hosts, process.env.EXPO_PUBLIC_XCARD_API)
    addHost(hosts, process.env.EXPO_PUBLIC_VITE_API_PATH)
    addHost(hosts, process.env.EXPO_PUBLIC_INTERNAL_WEB_HOSTS)
    return [...hosts]
}

export function isGoogleFormUrl(url) {
    try {
        const parsed = new URL(url)
        const host = parsed.hostname.toLowerCase()
        if (host === 'forms.gle' || host === 'forms.google.com') return true
        if (host === 'docs.google.com' || host.endsWith('.docs.google.com')) {
            return parsed.pathname.includes('/forms')
        }
        return false
    } catch {
        return false
    }
}

/** H5 常会整体替换 window.MSXBridge；用 setter 把 addCalendarEvent 钉回去。 */
export function getCalendarBridgeAttachScript() {
    return `
        (function () {
            function sendCalendarEvent(type, payload) {
                if (!window.ReactNativeWebView || !window.ReactNativeWebView.postMessage) return;
                window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: type,
                    payload: payload
                }));
            }

            function addCalendarEvent(payload) {
                sendCalendarEvent('ADD_CALENDAR_EVENT', payload || {});
            }

            function patchBridge(bridge) {
                var target = bridge && typeof bridge === 'object' ? bridge : {};
                try {
                    Object.defineProperty(target, 'addCalendarEvent', {
                        configurable: true,
                        enumerable: true,
                        writable: false,
                        value: addCalendarEvent
                    });
                } catch (e) {
                    target.addCalendarEvent = addCalendarEvent;
                }
                return target;
            }

            window.APP_ENV = 'expo';

            if (!window.__MSX_CALENDAR_BRIDGE_LOCKED__) {
                var current = patchBridge(window.MSXBridge);
                try {
                    Object.defineProperty(window, 'MSXBridge', {
                        configurable: true,
                        enumerable: true,
                        get: function () { return current; },
                        set: function (next) {
                            current = patchBridge(next);
                        }
                    });
                    window.__MSX_CALENDAR_BRIDGE_LOCKED__ = true;
                } catch (e) {
                    window.MSXBridge = current;
                }
            } else {
                window.MSXBridge = patchBridge(window.MSXBridge);
            }

            function reattach() {
                window.MSXBridge = patchBridge(window.MSXBridge);
            }
            document.addEventListener('DOMContentLoaded', reattach);
            window.addEventListener('load', reattach);
            setTimeout(reattach, 0);
            setTimeout(reattach, 300);
            setTimeout(reattach, 1500);
        })();
        true;
    `
}

export function getInjectScript({
    token = '',
    theme = 'light',
    language = defaultLanguage,
    url = 'xcard',
    userAgent = '',
    headers = {},
    allowedHosts = [],
} = {}) {
    const safeToken = JSON.stringify(String(token ?? ''))
    const safeTheme = JSON.stringify(String(theme ?? 'light'))
    const safeLanguage = JSON.stringify(
        language && typeof language === 'object' ? language : defaultLanguage,
    )
    const safeInitialTheme = JSON.stringify(theme === 'dark' ? 'dark' : 'light')
    const safeUrl = JSON.stringify(
        url === 'xcard' ? 'xcard' : url === 'ipo' ? '/ipo' : '/global-transfer',
    )
    const safeUserAgent = JSON.stringify(String(userAgent ?? ''))
    const safeAllowedHosts = JSON.stringify(allowedHosts.filter(Boolean))

    const headerHookScript = isProductionEnv
        ? buildWebViewHeaderHookScript(headers, allowedHosts)
        : ''

    return `
    (function () {
        var allowedHosts = ${safeAllowedHosts};
        var host = String(location.hostname || '').toLowerCase();
        var isFirstParty = allowedHosts.length === 0;
        for (var i = 0; i < allowedHosts.length; i++) {
            var allowedHost = String(allowedHosts[i] || '').toLowerCase();
            if (!allowedHost) continue;
            if (host === allowedHost || host.slice(-(allowedHost.length + 1)) === '.' + allowedHost) {
                isFirstParty = true;
                break;
            }
        }
        if (!isFirstParty) return;
        ${headerHookScript}
    (function () {
        function send(type, payload) {
            if (!window.ReactNativeWebView || !window.ReactNativeWebView.postMessage) return;
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: type,
                payload: payload
            }));
        }

        try {
            window.__MSX_APPLY_INITIAL_THEME__ = function (nextTheme) {
                var resolvedTheme = nextTheme === 'dark' ? 'dark' : 'light';
                var backgroundColor = resolvedTheme === 'dark' ? '#000000' : '#ffffff';
                var root = document.documentElement;
                var style = document.getElementById('__msx_initial_theme__');

                window.__MSX_EXPECTED_THEME__ = resolvedTheme;

                if (!style && root) {
                    style = document.createElement('style');
                    style.id = '__msx_initial_theme__';
                    (document.head || root).appendChild(style);
                }

                if (root) {
                    // The H5 CSS uses html.dark/html.light as its theme switch. Applying only a
                    // background leaves page containers on the default light CSS variables.
                    root.classList.remove('dark', 'light');
                    root.classList.add(resolvedTheme);
                    root.style.setProperty('background-color', backgroundColor, 'important');
                    root.style.setProperty('color-scheme', resolvedTheme, 'important');
                }

                if (!window.__MSX_THEME_CLASS_OBSERVER__ && root && typeof MutationObserver !== 'undefined') {
                    window.__MSX_THEME_CLASS_OBSERVER__ = new MutationObserver(function () {
                        var expectedTheme = window.__MSX_EXPECTED_THEME__;
                        if (expectedTheme && !root.classList.contains(expectedTheme)) {
                            root.classList.remove('dark', 'light');
                            root.classList.add(expectedTheme);
                        }
                    });
                    window.__MSX_THEME_CLASS_OBSERVER__.observe(root, {
                        attributes: true,
                        attributeFilter: ['class'],
                    });
                }

                if (style) {
                    style.textContent = 'html,body,#root{background-color:' + backgroundColor + '!important;color-scheme:' + resolvedTheme + '!important;}';
                }
            };

            // H5 applies its theme from a React effect. Set the document background before its
            // first paint so WKWebView never exposes the default white page in dark mode.
            window.__MSX_APPLY_INITIAL_THEME__(${safeInitialTheme});
            document.addEventListener('DOMContentLoaded', function () {
                window.__MSX_APPLY_INITIAL_THEME__(${safeInitialTheme});
            }, { once: true });
            window.APP_ENV = 'expo';
            ${getCalendarBridgeAttachScript()}

            localStorage.setItem('token', ${safeToken});
            window.token = ${safeToken};
            localStorage.setItem('theme', ${safeTheme});
            localStorage.setItem('user-agent', ${safeUserAgent});

            var __appLang = ${safeLanguage};

            window.APP_EMBED_ENTRY = ${safeUrl};
            window.APP_USER_AGENT = ${safeUserAgent};

            localStorage.setItem('language', __appLang.id);

            window.dispatchEvent(new CustomEvent('APP_TOKEN_CHANGE', {
                detail: { token: ${safeToken} }
            }));

            window.dispatchEvent(new CustomEvent('APP_THEME_CHANGE', {
                detail: { theme: ${safeTheme} }
            }));

            window.dispatchEvent(new CustomEvent('APP_LANGUAGE_CHANGE', {
                detail: { language: __appLang.id }
            }));

            window.dispatchEvent(new CustomEvent('APP_USER_AGENT_CHANGE', {
                detail: { userAgent: ${safeUserAgent} }
            }));

            // RN -> H5 通信入口
            window.addEventListener("message", function(event){
                console.log("RN message:", event.data);
            });

            send("INJECTION_COMPLETE", {
                ready: true
            });
        } catch (e) {
            send("INJECTION_ERROR", {
                message: String(e && e.message ? e.message : e)
            });
        }

    })();
    })();
    true;
    `
}
