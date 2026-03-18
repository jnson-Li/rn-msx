export function getInjectScript() {
    return `
    (function () {

        window.APP_ENV = 'expo';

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
