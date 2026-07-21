import { buildWebViewHeaderHookScript } from '@/utils/webview-header-hook'

const defaultLanguage = { id: 'en', title: 'English' }

export function getInjectScript({
    token = '',
    theme = 'light',
    language = defaultLanguage,
    url = 'xcard',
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
    return `
    ${buildWebViewHeaderHookScript(headers)}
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
            localStorage.setItem('theme', ${safeTheme});

            var __appLang = ${safeLanguage};

            window.APP_EMBED_ENTRY = ${safeUrl};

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
