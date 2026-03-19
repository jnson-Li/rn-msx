import WebViewManager from './WebViewManager'

export function syncToken(token) {
    const safeToken = JSON.stringify(String(token ?? ''))
    WebViewManager.inject(`
        localStorage.setItem('token', ${safeToken});

        window.dispatchEvent(new CustomEvent('APP_TOKEN_CHANGE', {
            detail: { theme: '${safeToken}' }
        }));
        
        true;
    `)
}

export function syncTheme(theme) {
    const safeTheme = JSON.stringify(String(theme ?? 'light'))
    WebViewManager.inject(`
        localStorage.setItem('theme', ${safeTheme});

        window.dispatchEvent(new CustomEvent('APP_THEME_CHANGE', {
            detail: { theme: '${theme}' }
        }));

        true;
    `)
}
