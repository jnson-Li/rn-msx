/**
 * H5 链接跳转处理（window.open / target="_blank" / 普通 <a>）
 *
 * 授权域名内：在当前 WebView 内跳转
 * 授权域名外：交给系统浏览器（Linking.openURL）
 */

import { Linking } from 'react-native'

import { validateUrlAgainstWebAuthDomain } from './webAuthDomain'

/** allow: WebView 内跳转 | external: 系统浏览器 | block: 拦截 */
export type LinkNavigationAction = 'allow' | 'external' | 'block'

/** window.open 中间态、blob 预览等，不做域名校验 */
const INLINE_NAVIGATION_PREFIXES = ['about:', 'blob:', 'data:']

export function isInlineNavigationUrl(url: string): boolean {
    const lower = url.trim().toLowerCase()
    return INLINE_NAVIGATION_PREFIXES.some((prefix) => lower.startsWith(prefix))
}

export function resolveLinkNavigationAction(
    url: string,
    webAuthDomain?: string | null,
): { action: LinkNavigationAction; hostname?: string } {
    const trimmed = url?.trim()
    if (!trimmed) {
        return { action: 'block' }
    }

    if (isInlineNavigationUrl(trimmed)) {
        return { action: 'allow' }
    }

    let parsed: URL
    try {
        parsed = new URL(trimmed)
    } catch {
        return { action: 'block' }
    }

    const scheme = parsed.protocol.replace(':', '').toLowerCase()

    if (scheme === 'http' || scheme === 'https') {
        const check = validateUrlAgainstWebAuthDomain(trimmed, webAuthDomain)
        if (check.ok) {
            return { action: 'allow' }
        }
        // 不在白名单：不阻止访问，改由系统浏览器打开
        return { action: 'external', hostname: check.hostname }
    }

    if (scheme === 'tel' || scheme === 'mailto' || scheme === 'sms') {
        return { action: 'external' }
    }

    return { action: 'external' }
}

export async function openExternalUrl(url: string): Promise<boolean> {
    try {
        const canOpen = await Linking.canOpenURL(url)
        if (!canOpen) return false
        await Linking.openURL(url)
        return true
    } catch {
        return false
    }
}
