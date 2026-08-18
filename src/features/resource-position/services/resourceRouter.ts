import navigation, { navigationRef } from '@/navigation/navigation'
import { openBannerLink } from '@/utils/bannerLink'

/**
 * 资源位统一跳转入口（MRD 第 4 节的 ResourceRouter）。
 *
 * scheme 解析放在 utils/bannerLink.js，和 banner、推送共用一套规则；
 * 这里只负责资源位特有的部分：同路由重复跳转的修正、异常兜底和日志。
 * 弹窗/浮窗组件只管把 appUrl 丢进来，不要在组件里硬编码业务页面。
 */

/**
 * navigation.navigate() 会静默丢弃「同路由同参数」的跳转（navigation/navigation.js），
 * 而资源位经常就出现在目标页上（例如首页浮窗指向首页某个子页），
 * 因此同名路由改用 push，保证点击一定有反馈。
 */
const resourceNavigator = {
    navigate: (name: string, params?: Record<string, unknown>) => {
        if (navigationRef.isReady() && navigationRef.getCurrentRoute()?.name === name) {
            navigation.push(name, params)
            return
        }

        navigation.navigate(name, params)
    },
}

export type ResourceLinkType = 'app' | 'web' | 'unknown' | 'invalid'

/**
 * 打开资源位配置的跳转地址。
 *
 * openBannerLink 在跳 web 前会 await 免翻墙域名解析，失败会连跳转一起吞掉，
 * 所以这里的 try/catch 是必须的。
 *
 * @returns 是否成功发起了跳转；'unknown' / 'invalid' 不是异常，只是没配对路径。
 */
export const openResourceLink = async (appUrl: string, title = ''): Promise<boolean> => {
    if (typeof appUrl !== 'string' || !appUrl.trim()) return false

    try {
        const parsed = await openBannerLink({
            linkUrl: appUrl.trim(),
            navigation: resourceNavigator,
            title,
        })
        const type = parsed?.type as ResourceLinkType | undefined

        if (type !== 'app' && type !== 'web') {
            console.warn('[resource-position] 无法识别的 appUrl', appUrl, type)
            return false
        }

        return true
    } catch (error) {
        console.warn('[resource-position] appUrl 跳转失败', appUrl, error)
        return false
    }
}
