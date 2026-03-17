import WebViewManager from './WebViewManager'

export function syncToken(token) {
    WebViewManager.inject(`
        localStorage.setItem('token', '${token}');
        window.dispatchEvent(new Event('tokenChange'));
        true;
    `)
}

export function syncTheme(theme) {
    WebViewManager.inject(`
        localStorage.setItem('theme', '${theme}');
        window.dispatchEvent(new Event('themeChange'));
        true;
    `)
}
