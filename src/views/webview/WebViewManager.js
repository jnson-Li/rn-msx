class WebViewManager {
    static instance = null

    webviewRef = null
    ready = false
    queue = []

    static getInstance() {
        if (!this.instance) {
            this.instance = new WebViewManager()
        }
        return this.instance
    }

    setRef(ref) {
        this.webviewRef = ref
    }

    markReady() {
        this.ready = true

        this.queue.forEach((js) => {
            this.inject(js)
        })

        this.queue = []
    }

    inject(js) {
        if (this.webviewRef && this.ready) {
            this.webviewRef.injectJavaScript(js)
        } else {
            this.queue.push(js)
        }
    }

    postMessage(data) {
        this.inject(`
            window.postMessage(${JSON.stringify(data)}, '*');
            true;
        `)
    }
}

export default WebViewManager.getInstance()
