// webviewSync.js
import WebViewManager from './WebViewManager'

export function syncToken(token) {
    const safeToken = JSON.stringify(String(token ?? ''))
    WebViewManager.inject(`
        try {
            localStorage.setItem('token', ${safeToken});
            window.token = ${safeToken};

            window.dispatchEvent(new CustomEvent('APP_TOKEN_CHANGE', {
                detail: { token: ${safeToken} }  
            }));
            
        } catch (e) {
            console.error('Token sync failed:', e);
        }
        true;
    `)
}

/** 将 RN 侧安全区与 WebView 底部留白同步到 H5（供 env(safe-area) 不足或 100vh 穿透时使用） */
export function syncWebViewInsets({ top = 0, bottom = 0, layoutBottom = 0 } = {}) {
    const t = Number(top) || 0
    const b = Number(bottom) || 0
    const lb = Number(layoutBottom) || 0
    WebViewManager.inject(`
        try {
            var r = document.documentElement;
            r.style.setProperty('--rn-safe-area-inset-top', '${t}px');
            r.style.setProperty('--rn-safe-area-inset-bottom', '${b}px');
            r.style.setProperty('--rn-webview-layout-bottom', '${lb}px');
            window.dispatchEvent(new CustomEvent('APP_SAFE_AREA_INSETS', {
                detail: { top: ${t}, bottom: ${b}, layoutBottom: ${lb} }
            }));
        } catch (e) {
            console.error('Safe area sync failed:', e);
        }
        true;
    `)
}

export function syncTheme(theme) {
    const safeTheme = JSON.stringify(theme) // 使用 JSON.stringify 更安全
    WebViewManager.inject(`
        try {
            localStorage.setItem('theme', ${safeTheme});
            if (window.__MSX_APPLY_INITIAL_THEME__) {
                window.__MSX_APPLY_INITIAL_THEME__(${safeTheme});
            }
            
            window.dispatchEvent(new CustomEvent('APP_THEME_CHANGE', {
                detail: { theme: ${safeTheme} } 
            }));
            
        } catch (e) {
            console.error('Theme sync failed:', e);
        }
        true;
    `)
}

/** 通知 H5 进入钱包等场景需刷新数据（与 APP_TOKEN_CHANGE 等事件一致，由页面监听） */
export function syncReload() {
    WebViewManager.inject(`
        try {
            window.dispatchEvent(new CustomEvent('APP_RELOAD_CHANGE', {
                detail: {}
            }));
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'RELOAD',
                payload: {}
            }));
        } catch (e) {
            console.error('Reload sync failed:', e);
        }
        true;
    `)
}

/** 与偏好设置里切换语言后 Redux 一致，同步到 H5（localStorage + APP_LANGUAGE_CHANGE） */
export function syncLanguage(language) {
    const lang =
        language && typeof language === 'object' ? language : { id: 'en', title: 'English' }
    const safeLang = JSON.stringify(lang)
    WebViewManager.inject(`
        try {
            var lang = ${safeLang};
            localStorage.setItem('language', '${lang.id}');
            window.dispatchEvent(new CustomEvent('APP_LANGUAGE_CHANGE', {
                detail: { language: '${lang.id}' }
            }));
        } catch (e) {
            console.error('Language sync failed:', e);
        }
        true;
    `)
}
