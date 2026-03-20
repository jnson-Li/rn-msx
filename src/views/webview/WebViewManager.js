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
        this.flushQueue()
    }

    markReady() {
        this.ready = true
        this.flushQueue()
    }

    flushQueue() {
        if (!this.webviewRef || !this.ready || this.queue.length === 0) return
        const pending = [...this.queue]
        this.queue = []
        pending.forEach((js) => {
            this.webviewRef.injectJavaScript(js)
        })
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
