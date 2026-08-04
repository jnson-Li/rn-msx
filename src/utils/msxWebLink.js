// 运营后台下发的自家 web 地址（https://msx.com/en/xxx，也可能是 /xxx 相对路径），
// 统一解析成 App 内的跳转目标；解析不出来的交给 openBannerLink 走 WebView。
const MSX_WEB_HOSTS = new Set(['msx.com', 'www.msx.com', 'x.msx.com'])

// web 路径里的语言前缀，和 i18n 的 zh_TW 写法都兼容
const LOCALE_SEGMENTS = new Set([
    'en',
    'zh',
    'zh-cn',
    'zh-tw',
    'zh_tw',
    'ru',
    'ja',
    'ko',
    'pt',
    'es',
])

export const isMsxWebHost = (hostname) => MSX_WEB_HOSTS.has(String(hostname).toLowerCase())

// 去掉路径开头的 en / zh-TW 这类语言段，避免重复拼接
export const stripWebLocalePrefix = (path) => {
    const value = String(path ?? '').replace(/^\/+/, '')
    const slashIndex = value.indexOf('/')
    const head = slashIndex >= 0 ? value.slice(0, slashIndex) : value

    if (!LOCALE_SEGMENTS.has(head.toLowerCase())) return value

    return slashIndex >= 0 ? value.slice(slashIndex + 1) : ''
}

const safeDecode = (segment) => {
    try {
        return decodeURIComponent(segment)
    } catch {
        return segment
    }
}

const toPathSegments = (linkUrl) => {
    if (typeof linkUrl !== 'string' || !linkUrl.trim()) return null

    let pathname = linkUrl.trim()

    if (/^https?:\/\//i.test(pathname)) {
        try {
            const url = new URL(pathname)
            if (!MSX_WEB_HOSTS.has(url.hostname)) return null
            pathname = url.pathname
        } catch {
            return null
        }
    } else if (/^[a-z][a-z\d+\-.]*:/i.test(pathname)) {
        // app://navigate/... 这类自定义协议由 openBannerLink 处理
        return null
    }

    const segments = pathname
        .split(/[?#]/)[0]
        .split('/')
        .map((segment) => safeDecode(segment.trim()))
        .filter(Boolean)

    // 去掉 /en、/zh-TW 这种语言前缀
    if (segments.length > 0 && LOCALE_SEGMENTS.has(segments[0].toLowerCase())) {
        segments.shift()
    }

    return segments
}

export const resolveMsxWebLink = (linkUrl) => {
    const segments = toPathSegments(linkUrl)
    if (!segments || segments.length === 0) return null

    const [first, ...rest] = segments

    // 站内信详情：/notice-center-detail/{alias}
    if (first === 'notice-center-detail') {
        return rest[0] ? { type: 'noticeDetail', alias: rest[0] } : null
    }

    // 帮助中心文章：/help-center/.../{uniqueId}，uniqueId 是结尾的 32 位 hex
    if (first === 'help-center') {
        const last = rest[rest.length - 1] ?? ''
        return /^[0-9a-f]{32}$/i.test(last) ? { type: 'helpArticle', uniqueId: last } : null
    }

    // 合约：/contract-trading/GOOGL 或 /trade/rwa/contract/GOOGL
    const contractSymbol =
        first === 'contract-trading'
            ? rest[0]
            : first === 'trade' && rest[0] === 'rwa' && rest[1] === 'contract'
              ? rest[2]
              : null
    if (contractSymbol) return { type: 'contract', symbol: contractSymbol }

    // 现货：/stock-details/GOOGL 或 /trade/rwa/spot/GOOGL
    const spotSymbol =
        first === 'stock-details'
            ? rest[0]
            : first === 'trade' && rest[0] === 'rwa' && rest[1] === 'spot'
              ? rest[2]
              : null
    if (spotSymbol) return { type: 'spot', symbol: spotSymbol }

    return null
}
