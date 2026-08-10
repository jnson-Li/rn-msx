import { buildWebViewHeaderHookScript } from '@/utils/webview-header-hook'

const defaultLanguage = { id: 'en', title: 'English' }
const isProductionEnv = process.env.EXPO_PUBLIC_APP_VARIANT === 'production' || process.env.EXPO_PUBLIC_APP_VARIANT === 'production-android'

export function getInjectScript({
    token = '',
    theme = 'light',
    language = defaultLanguage,
    url = 'xcard',
    userAgent = '',
    headers = {},
} = {}) {
    const safeToken = JSON.stringify(String(token ?? ''))
    const safeTheme = JSON.stringify(String(theme ?? 'light'))
    const safeLanguage = JSON.stringify(
        language && typeof language === 'object' ? language : defaultLanguage,
    )
    const safeUrl = JSON.stringify(
        url === 'xcard' ? 'xcard' : url === 'ipo' ? '/ipo' : '/global-transfer',
    )
    const safeUserAgent = JSON.stringify(String(userAgent ?? ''))

    const headerHookScript = isProductionEnv ? buildWebViewHeaderHookScript(headers) : ''

    return `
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
            window.APP_ENV = 'expo';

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
    true;
    `
}
