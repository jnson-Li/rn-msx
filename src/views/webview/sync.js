// webviewSync.js
import WebViewManager from './WebViewManager'

export function syncToken(token) {
    const safeToken = JSON.stringify(String(token ?? ''))
    WebViewManager.inject(`
        try {
            localStorage.setItem('token', ${safeToken});
            
            window.dispatchEvent(new CustomEvent('APP_TOKEN_CHANGE', {
                detail: { token: ${safeToken} }  
            }));
            
        } catch (e) {
            console.error('Token sync failed:', e);
        }
        true;
    `)
}

export function syncTheme(theme) {
    const safeTheme = JSON.stringify(theme) // 使用 JSON.stringify 更安全
    WebViewManager.inject(`
        try {
            localStorage.setItem('theme', ${safeTheme});
            
            window.dispatchEvent(new CustomEvent('APP_THEME_CHANGE', {
                detail: { theme: ${safeTheme} } 
            }));
            
        } catch (e) {
            console.error('Theme sync failed:', e);
        }
        true;
    `)
}
