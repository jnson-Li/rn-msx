import { getProductionAccessibleWebViewBaseURL } from '@/api/api-domain-selector'

const APP_NAVIGATE_PREFIX = 'app://navigate/'
const MSX_SCHEME_PREFIX = 'msx://'

/**
 * 站内资源位（弹窗/浮窗）下发的 msx:// 业务路径 → 原生路由名。
 * path 取小写、去掉首尾斜杠后的完整路径，例如 'activity/bonus'。
 *
 * 后端《Resource Position》文档给的示例是 msx://activity/bonus、msx://reward/home，
 * 这类业务路径与 App 现有路由名对不上，属于「App URL 统一格式」待确认项。
 * 确认前这张表保持为空：没配的 path 会落到 unknown 分支，只是点了没反应，
 * 好过瞎猜路由名把用户带到错误页面。运营需要新路径时在这里补一行即可。
 *
 * 另外 msx://navigate/RouteName/Nested?a=1 与 app://navigate/ 同语法，无需配置。
 */
const MSX_PATH_ROUTE_MAP = {}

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

/**
 * 解析资源位下发的 msx:// 链接。
 * 统一产出与 app://navigate/ 相同的 { type: 'app', routeName, navigationParams } 结构，
 * 这样 openBannerLink 以及现有的 banner / 推送调用方都不用改。
 */
const parseMsxSchemeUrl = (linkUrl, normalizedLink) => {
    const routePath = normalizedLink.slice(MSX_SCHEME_PREFIX.length)
    const [pathname = '', queryString = ''] = routePath.split('?')
    const segments = pathname
        .split('/')
        .map((segment) => decodeURIComponent(segment.trim()))
        .filter(Boolean)
    const queryParams = toQueryParams(queryString)

    if (segments.length === 0) {
        return { type: 'invalid', raw: linkUrl }
    }

    // msx://navigate/RouteName/Nested?a=1 —— 与 app://navigate/ 完全同义
    if (segments[0].toLowerCase() === 'navigate' && segments.length > 1) {
        const [, routeName, ...nestedSegments] = segments

        return {
            type: 'app',
            raw: linkUrl,
            routeName,
            routeSegments: segments.slice(1),
            queryParams,
            navigationParams:
                nestedSegments.length > 0
                    ? buildNestedScreenParams(nestedSegments, queryParams)
                    : queryParams,
        }
    }

    const routeName = MSX_PATH_ROUTE_MAP[segments.join('/').toLowerCase()]

    if (!routeName) {
        return { type: 'unknown', raw: linkUrl, scheme: 'msx' }
    }

    return {
        type: 'app',
        raw: linkUrl,
        routeName,
        routeSegments: segments,
        queryParams,
        navigationParams: queryParams,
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

    if (normalizedLink.toLowerCase().startsWith(MSX_SCHEME_PREFIX)) {
        return parseMsxSchemeUrl(linkUrl, normalizedLink)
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
