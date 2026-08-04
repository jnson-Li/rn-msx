// 区分「请求没打通」和「服务端已经返回、只是没有数据」：
// 前者才该显示加载失败页（重新加载），后者应该显示暂无数据。
export const isNetworkFailure = (error) => {
    if (!error) return false
    // 401 由响应拦截器统一强退到登录页，页面不必再翻到失败页
    if (error.isUnauthorized) return false

    const status = error?.response?.status
    // 拿到了 HTTP 响应：只有服务端自身报错（5xx）才算加载失败，重试才有意义
    if (status) return status >= 500

    // 没有响应：断网、DNS 失败、超时
    return true
}
