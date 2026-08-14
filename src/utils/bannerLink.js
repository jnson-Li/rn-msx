import { getProductionAccessibleWebViewBaseURL } from '@/api/api-domain-selector'

const APP_NAVIGATE_PREFIX = 'app://navigate/'

// 是否自家地址
const INTERNAL_WEB_HOSTS = new Set([
    'x.msx.com',
    'app1.fdahuiugga2da9cc.com',
    'app1.skuyigbjda999adx.com',
    'app1.jkioujhgga8888kkox.com',
])

// 正式免翻墙
const ACCESSIBLE_WEB_HOSTS = new Set([
    'x.msx.com',
    'msx.com',
    'app1.fdahuiugga2da9cc.com',
    'app1.skuyigbjda999adx.com',
    'app1.jkioujhgga8888kkox.com',
])

const addEnvHost = (value) => {
    try {
        if (!value) return
        INTERNAL_WEB_HOSTS.add(new URL(value).host)
    } catch {}
}

const addEnvHosts = (value) => {
    String(value || '')
        .split(',')
        .map((host) => host.trim())
        .filter(Boolean)
        .forEach(addEnvHost)
}

addEnvHost(process.env.EXPO_PUBLIC_XCARD_API)
addEnvHost(process.env.EXPO_PUBLIC_VITE_API_PATH)
addEnvHosts(process.env.EXPO_PUBLIC_INTERNAL_WEB_HOSTS)

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0

const toQueryParams = (queryString) => {
    const params = {}

    if (!isNonEmptyString(queryString)) return params

    queryString.split('&').forEach((pair) => {
        if (!pair) return

        const [rawKey = '', rawValue = ''] = pair.split('=')
        const key = decodeURIComponent(rawKey.trim())
        if (!key) return

        params[key] = decodeURIComponent(rawValue.trim())
    })

    return params
}

const buildNestedScreenParams = (segments, params) => {
    const [screen, ...rest] = segments

    if (!screen) return params
    if (rest.length === 0) {
        return Object.keys(params).length > 0 ? { screen, params } : { screen }
    }

    return {
        screen,
        params: buildNestedScreenParams(rest, params),
    }
}

const mapToAccessibleWebUrl = async (url) => {
    const parsed = new URL(url)

    // 只有正式内部 H5 域名才做免翻墙转换；测试域名和第三方域名保持原样。
    if (!ACCESSIBLE_WEB_HOSTS.has(parsed.host)) {
        return url
    }

    const baseURL = await getProductionAccessibleWebViewBaseURL()

    const normalizedBase = baseURL.replace(/\/+$/, '')
    // 运营后台下发的是正式 path 路径，这里统一转成免翻墙站点使用的 hash 路由。
    let route = ''

    if (parsed.hash) {
        route = parsed.hash.replace(/^#\/?/, '')
    } else {
        const path = parsed.pathname.replace(/^\/+/, '')
        const search = parsed.search || ''
        route = `${path}${search}`
    }
    return `${normalizedBase}/#${route}`
}

const isInternalWebUrl = (url) => {
    try {
        return INTERNAL_WEB_HOSTS.has(new URL(url).host)
    } catch {
        return false
    }
}

export const parseBannerLinkUrl = (linkUrl) => {
    if (!isNonEmptyString(linkUrl)) {
        return { type: 'invalid', raw: linkUrl }
    }

    const normalizedLink = linkUrl.trim()

    if (/^https?:\/\//i.test(normalizedLink)) {
        return {
            type: 'web',
            raw: linkUrl,
            url: normalizedLink,
        }
    }

    if (!normalizedLink.startsWith(APP_NAVIGATE_PREFIX)) {
        return {
            type: 'unknown',
            raw: linkUrl,
            scheme: normalizedLink.split(':')[0] || '',
        }
    }

    const routePath = normalizedLink.slice(APP_NAVIGATE_PREFIX.length)
    const [pathname = '', queryString = ''] = routePath.split('?')
    const routeSegments = pathname
        .split('/')
        .map((segment) => decodeURIComponent(segment.trim()))
        .filter(Boolean)
    const queryParams = toQueryParams(queryString)

    if (routeSegments.length === 0) {
        return { type: 'invalid', raw: linkUrl }
    }

    const [routeName, ...nestedSegments] = routeSegments
    const navigationParams =
        nestedSegments.length > 0
            ? buildNestedScreenParams(nestedSegments, queryParams)
            : queryParams

    return {
        type: 'app',
        raw: linkUrl,
        routeName,
        routeSegments,
        queryParams,
        navigationParams,
    }
}

export const openBannerLink = async ({ linkUrl, navigation, title }) => {
    const parsed = parseBannerLinkUrl(linkUrl)
    if (parsed.type === 'app') {
        navigation?.navigate?.(parsed.routeName, parsed.navigationParams)
        return parsed
    }

    if (parsed.type === 'web') {
        const isInternal = isInternalWebUrl(parsed.url)
        const accessibleUrl = await mapToAccessibleWebUrl(parsed.url)

        // 根据是否是内部 H5 域名来决定打开哪个页面
        navigation?.navigate?.(isInternal ? 'WebActivityPage' : 'ExternalWebPage', {
            title,
            webUrl: accessibleUrl,
        })

        return {
            ...parsed,
            url: accessibleUrl,
        }
    }

    return parsed
}
