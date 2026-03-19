export function getInjectScript({ token = '', theme = 'light' } = {}) {
    const safeToken = JSON.stringify(String(token ?? ''))
    const safeTheme = JSON.stringify(String(theme ?? 'light'))
    return `
    (function () {

        window.APP_ENV = 'expo';
        
        localStorage.setItem('token', ${safeToken});
        localStorage.setItem('theme', ${safeTheme});

        window.dispatchEvent(new CustomEvent('APP_TOKEN_CHANGE', {
            detail: { theme: '${safeToken}' }
        }));

        window.dispatchEvent(new CustomEvent('APP_THEME_CHANGE', {
            detail: { theme: '${safeTheme}' }
        }));

        function send(type, payload) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: type,
                payload: payload
            }));
        }

        // RN -> H5 通信入口
        window.addEventListener("message", function(event){
            console.log("RN message:", event.data)
        });

        send("INJECTION_COMPLETE", {
            ready: true
        });

    })();
    true;
    `
}
