// 推送服务：EngageLab MTPush（极光海外版）。历史命名沿用 jpush（bindJPushDevice 等），
// 后端接口与 registration_id 语义不变。
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import MTPush from 'mtpush-react-native'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import pkg from '../../package.json'
import i18n from '@/utils/i18n'
import { showGlobalToast } from '@/utils/handle-response-error'
import { bindAppPushDevice, updateAppPushDeviceLanguage, unbindAppPushDevice } from '@/api/app-push'
import navigation, { navigationRef } from '@/navigation/navigation'
import { openBannerLink } from '@/utils/bannerLink'

const REGISTRATION_ID_STORAGE_KEY = 'jpush_registration_id'
const REGISTRATION_ID_RETRY_COUNT = 10
const REGISTRATION_ID_RETRY_INTERVAL = 3000

let isInitialized = false
let isFetchingRegistrationId = false
let registrationId = ''
// 本次会话已成功绑定的签名（regId|version|platform|language），避免重复 bind
let lastBoundSignature = ''
// 服务端当前已同步的语言，语言未变时跳过 language 接口
let lastSyncedLanguage = ''

const wait = (timeout) => new Promise((resolve) => setTimeout(resolve, timeout))

// SDK 未初始化（appKey 缺失/非法）时原生回调可能永不触发，超时兜底避免 await 卡死
const REGISTRATION_ID_CALLBACK_TIMEOUT = 5000

// iOS resCode 依赖 patches/mtpush-react-native 补丁透传；1011 = 模拟器不支持
const getRegistrationIdAsync = () =>
    new Promise((resolve) => {
        const timer = setTimeout(
            () => resolve({ regId: '', resCode: 'callback timeout' }),
            REGISTRATION_ID_CALLBACK_TIMEOUT,
        )
        try {
            MTPush.getRegistrationID((result) => {
                clearTimeout(timer)
                resolve({ regId: result?.registerID || '', resCode: result?.resCode ?? null })
            })
        } catch (error) {
            clearTimeout(timer)
            console.warn('[jpush] getRegistrationID failed:', error)
            resolve({ regId: '', resCode: String(error?.message || error) })
        }
    })

const readCachedRegistrationId = async () => {
    if (registrationId) return registrationId
    try {
        return (await AsyncStorage.getItem(REGISTRATION_ID_STORAGE_KEY)) || ''
    } catch {
        return ''
    }
}

/**
 * JPush 注册是异步的（依赖长连接建立），轮询直到拿到 RegistrationID
 */
const refreshRegistrationId = async () => {
    if (registrationId) return registrationId
    if (isFetchingRegistrationId) return ''

    isFetchingRegistrationId = true
    try {
        for (let attempt = 0; attempt < REGISTRATION_ID_RETRY_COUNT; attempt++) {
            try {
                const { regId, resCode } = await getRegistrationIdAsync()
                if (regId) {
                    registrationId = regId
                    console.log('[jpush] registrationID:', regId)
                    AsyncStorage.setItem(REGISTRATION_ID_STORAGE_KEY, regId).catch(() => {})
                    showGlobalToast('JPUSH connect success', { type: 'success' })
                    return regId
                }
                const detail =
                    resCode != null
                        ? ` (resCode=${resCode}${resCode === 1011 ? ', 模拟器不支持' : ''})`
                        : ''
                console.log(`${attempt + 1} JPUSH connect error${detail}`)
                showGlobalToast(`${attempt + 1} JPUSH connect error${detail}`, { type: 'error' })
                await wait(REGISTRATION_ID_RETRY_INTERVAL)
            } catch (err) {
                showGlobalToast(`${attempt + 1} JPUSH connect error\n${JSON.stringify(err)}`, {
                    type: 'error',
                })
            }
        }
        // 轮询结束仍拿不到 registerID，视为推送连接失败
        showGlobalToast('JPUSH connect error', { type: 'error' })
    } finally {
        isFetchingRegistrationId = false
    }
    return ''
}

/**
 * 把当前设备绑定到推送服务（后端支持匿名绑定，不要求登录态；
 * 登录成功后传 force: true 重新绑定，把设备关联到用户）
 */
export const bindJPushDevice = async ({ force = false } = {}) => {
    try {
        console.log('bind start')
        const regId = registrationId || (await refreshRegistrationId())
        if (!regId) return

        const language = i18n.language || 'en'
        const signature = [regId, pkg.version, Platform.OS, language].join('|')
        if (!force && signature === lastBoundSignature) return

        await bindAppPushDevice({
            app_version: pkg.version,
            language,
            platform: Platform.OS,
            registration_id: regId,
        })
        lastBoundSignature = signature
        lastSyncedLanguage = language
        console.log('[jpush] device bound:', signature)
    } catch (error) {
        console.warn('[jpush] bind failed:', error?.message || error)
    }
}

/**
 * 解绑推送设备，登出流程中调用（token 清除前）
 * 同步读取 token/regId 快照后发请求，不阻塞登出流程
 */
export const unbindJPushDevice = async () => {
    try {
        // 一次性并发读取，保证在调用方随后 removeItem('token') 之前完成入队
        const [regId, token] = await Promise.all([
            readCachedRegistrationId(),
            AsyncStorage.getItem('token'),
        ])
        if (!regId) return

        lastBoundSignature = ''
        await unbindAppPushDevice(
            { registration_id: regId },
            token ? { Authorization: token } : undefined,
        )
        console.log('[jpush] device unbound')
    } catch (error) {
        console.warn('[jpush] unbind failed:', error?.message || error)
    }
}

/**
 * 语言切换后同步到推送服务（设备维度，不要求登录态）
 */
const syncJPushLanguage = async () => {
    try {
        const regId = registrationId || (await readCachedRegistrationId())
        if (!regId) return

        const language = i18n.language || 'en'
        if (language === lastSyncedLanguage) return

        await updateAppPushDeviceLanguage({
            language,
            registration_id: regId,
        })
        lastSyncedLanguage = language
        console.log('[jpush] language synced:', language)
    } catch (error) {
        console.warn('[jpush] sync language failed:', error?.message || error)
    }
}

const onConnectEvent = (result) => {
    console.log('[jpush] connect event:', result)
    if (result?.connectEnable) {
        refreshRegistrationId().then((regId) => {
            if (regId) bindJPushDevice()
        })
    }
}

// 冷启动点通知时 NavigationContainer 还没挂载，等 ready 再跳
const NAVIGATION_READY_TIMEOUT = 15000
const NAVIGATION_READY_INTERVAL = 200
// iOS 冷启动下 getLaunchNoti 与原生 notificationOpened 事件可能投递同一条消息
const handledNotificationIds = new Set()

const waitForNavigationReady = async () => {
    const deadline = Date.now() + NAVIGATION_READY_TIMEOUT
    while (!navigationRef.isReady()) {
        if (Date.now() >= deadline) return false
        await wait(NAVIGATION_READY_INTERVAL)
    }
    return true
}

/**
 * 通知点击跳转：extras.click_link 复用 banner 的链接协议
 * app://navigate/RouteName?a=1 走原生路由，https:// 走 App 内 WebView
 */
const openNotificationClickLink = async (result) => {
    const clickLink = result?.extras?.click_link
    if (!clickLink) return

    const messageId = result?.messageID || clickLink
    if (handledNotificationIds.has(messageId)) return
    handledNotificationIds.add(messageId)

    if (!(await waitForNavigationReady())) {
        console.warn('[jpush] navigation 未就绪，click_link 丢弃:', clickLink)
        return
    }

    try {
        const parsed = await openBannerLink({
            linkUrl: clickLink,
            navigation,
            title: result?.title || '',
        })
        if (parsed?.type === 'app' || parsed?.type === 'web') {
            console.log('[jpush] click_link opened:', parsed.type, clickLink)
        } else {
            console.warn('[jpush] click_link 无法识别:', clickLink, parsed)
        }
    } catch (error) {
        console.warn('[jpush] open click_link failed:', error?.message || error, clickLink)
    }
}

const onNotificationEvent = (result) => {
    console.log('[jpush] notification event:', result)
    // notificationEventType: notificationArrived | notificationOpened | notificationDismissed
    if (result?.notificationEventType !== 'notificationOpened') return
    openNotificationClickLink(result)
}

const onCustomMessageEvent = (result) => {
    console.log('[jpush] custom message:', result)
}

/** Android 13+ 通知权限为运行时权限，不申请则通知无法展示 */
const requestNotificationPermission = async () => {
    if (Platform.OS !== 'android') return
    try {
        const { status } = await Notifications.getPermissionsAsync()
        if (status !== 'granted') {
            await Notifications.requestPermissionsAsync()
        }
    } catch (error) {
        console.warn('[jpush] request notification permission failed:', error)
    }
}

/**
 * 进项目时调用一次（组件挂载后，保证通知点击事件回调正常）
 */
export const initJPush = async () => {
    if (isInitialized) return
    isInitialized = true

    try {
        MTPush.setLoggerEnable(__DEV__)

        // 监听必须在 init 之前注册：两端的 init 都会把冷启动缓存的 notificationOpened
        // 立刻补发一次（Android 读 NOTIFICATION_BUNDLE，iOS 读 RCTMTPushEventQueue），
        // 原生事件不做缓冲，注册晚了这条事件就永远收不到
        MTPush.addConnectEventListener(onConnectEvent)
        MTPush.addNotificationListener(onNotificationEvent)
        MTPush.addCustomMessageListener(onCustomMessageEvent)

        try {
            if (Platform.OS === 'android') {
                // Android 从 AndroidManifest 读取 ENGAGELAB_PRIVATES_APPKEY
                //（由 mtpush-react-native 官方 config plugin 在 app.config.js 注入）
                MTPush.init()
            } else {
                // iOS 由 setupWithConfig 初始化（官方推荐方式），appKey 走 expo extra
                const extra = Constants?.expoConfig?.extra ?? {}
                const appKey = extra.MTPUSH_APP_KEY
                if (!appKey || appKey === 'your-mtpush-app-key') {
                    // 原生 setupWithConfig 参数不全会静默 return；延迟 toast 等 ToastProvider 挂载
                    console.error('[jpush] MTPUSH_APP_KEY 缺失或为占位值，SDK 不会初始化:', appKey)
                    setTimeout(() => {
                        showGlobalToast(
                            `JPUSH init skipped: MTPUSH_APP_KEY=${appKey}\n检查 eas.json 该 profile 的 env`,
                            { type: 'error' },
                        )
                    }, 1500)
                    return
                }
                MTPush.init({
                    appKey,
                    channel: extra.MTPUSH_CHANNEL || 'developer-default',
                    // 与 app.config.js 的 aps-environment 同源（test-ios/production 为 1）
                    production: extra.MTPUSH_APS_PRODUCTION ? 1 : 0,
                })
            }
        } catch (error) {
            const message = `MTPush.init failed\n${error?.message || String(error)}`
            console.error('[jpush]', message)
            // 延迟 toast，避免 ToastProvider 尚未挂载导致静默丢失
            setTimeout(() => showGlobalToast(message, { type: 'error' }), 1500)
            return
        }

        // iOS 冷启动兜底。注意 getLaunchNoti 读的是 self.bridge.launchOptions，
        // 新架构（newArchEnabled: true）下大概率取不到，真正生效的是上面 setupWithConfig
        // 里对 RCTMTPushEventQueue 的补发；这里靠 messageID 去重，重复投递也不会跳两次。
        if (Platform.OS === 'ios') {
            MTPush.getLaunchNoti((res) => {
                const launchNoti = res?.launchNoti
                if (!launchNoti || Object.keys(launchNoti).length === 0) return
                console.log('[jpush] launch noti:', launchNoti)
                openNotificationClickLink(launchNoti)
            })
        }

        // 覆盖所有语言切换入口（语言设置页、多端偏好同步等）
        i18n.on('languageChanged', () => {
            syncJPushLanguage()
        })

        await requestNotificationPermission()

        const regId = await refreshRegistrationId()
        if (regId) {
            await bindJPushDevice()
        }
    } catch (error) {
        console.error('[jpush] init failed:', error)
    }
}
