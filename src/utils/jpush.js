// 推送服务：EngageLab MTPush（极光海外版）。历史命名沿用 jpush（bindJPushDevice 等），
// 后端接口与 registration_id 语义不变。
import { AppState, DeviceEventEmitter, Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import MTPush from 'mtpush-react-native'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import pkg from '../../package.json'
import i18n from '@/utils/i18n'
import { bindAppPushDevice, updateAppPushDeviceLanguage, unbindAppPushDevice } from '@/api/app-push'
import navigation, { navigationRef } from '@/navigation/navigation'
import { openBannerLink } from '@/utils/bannerLink'

// mtpush-react-native 内部的 legacy 事件名（index.js 里的 NotificationEvent 常量），
// 新架构下 JS 默认走 TurboModule 通道，这个只用于冷启动补发的兜底订阅
const MTPUSH_LEGACY_NOTIFICATION_EVENT = 'NotificationEvent'
const MTPUSH_LEGACY_LOCAL_NOTIFICATION_EVENT = 'LocalNotificationEvent'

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

const hasLoginToken = async () => {
    try {
        return !!(await AsyncStorage.getItem('token'))
    } catch {
        return false
    }
}

/**
 * 关闭推送通道（登出后不再接收任何推送，含全量广播）
 * Android：MTPush.stopPush() 原生持久化，重启依然生效，必须 resumePush 才恢复
 * iOS：SDK 没有对应开关（stopPush/resumePush 在 JS 层就被 Platform 判断挡掉了），
 *       只能走系统级 unregisterForRemoteNotifications，由 APNs 侧停止投递
 */
const stopPushDelivery = async () => {
    try {
        if (Platform.OS === 'android') {
            MTPush.stopPush()
        } else {
            await Notifications.unregisterForNotificationsAsync()
        }
        console.log('[jpush] push stopped')
    } catch (error) {
        console.warn('[jpush] stop push failed:', error?.message || error)
    }
}

/**
 * 恢复推送通道（登录成功后调用）
 * iOS 重新向 APNs 注册，MTPushService 通过 swizzle 的
 * didRegisterForRemoteNotificationsWithDeviceToken 重新拿到 deviceToken
 */
const resumePushDelivery = async () => {
    try {
        if (Platform.OS === 'android') {
            MTPush.resumePush()
        } else {
            await Notifications.getDevicePushTokenAsync()
        }
        console.log('[jpush] push resumed')
    } catch (error) {
        console.warn('[jpush] resume push failed:', error?.message || error)
    }
}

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
                    return regId
                }
                const detail =
                    resCode != null
                        ? ` (resCode=${resCode}${resCode === 1011 ? ', 模拟器不支持' : ''})`
                        : ''
                console.log(`[jpush] connect retry ${attempt + 1}${detail}`)
                await wait(REGISTRATION_ID_RETRY_INTERVAL)
            } catch (err) {
                console.warn(`[jpush] connect retry ${attempt + 1} failed:`, err)
            }
        }
        // 轮询结束仍拿不到 registerID，视为推送连接失败
        console.warn('[jpush] connect failed: no registrationID after retries')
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
 * 登出时解绑推送设备并关闭推送通道（token 清除前调用）
 * 同步读取 token/regId 快照后发请求，不阻塞登出流程
 */
export const unbindJPushDevice = async () => {
    try {
        // 一次性并发读取，保证在调用方随后 removeItem('token') 之前完成入队
        const [regId, token] = await Promise.all([
            readCachedRegistrationId(),
            AsyncStorage.getItem('token'),
        ])

        lastBoundSignature = ''
        lastSyncedLanguage = ''

        if (regId) {
            await unbindAppPushDevice(
                { registration_id: regId },
                token ? { Authorization: token } : undefined,
            )
            console.log('[jpush] device unbound')
        }
    } catch (error) {
        console.warn('[jpush] unbind failed:', error?.message || error)
    } finally {
        // 解绑接口成败都要停推：解绑只摘掉「用户↔设备」映射，
        // 全量广播是 EngageLab 按 appKey 直接下发的，不查后端设备表
        await stopPushDelivery()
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
// 同一次点击会重复投递：Android 的 onNotificationClicked 会同时走 TurboModule 和 legacy
// 两个通道，iOS 冷启动下 getLaunchNoti 与原生 notificationOpened 也可能是同一条。
// 但去重只能在「同一次点击」的时间窗内生效：以前用不带过期的 Set 且 key 会退回 click_link，
// 进程活着的时候第二次推同一个链接就被永久判成重复丢掉了（杀掉 App 反而正常）。
const NOTIFICATION_DEDUPE_WINDOW = 5000
const handledNotifications = new Map()

const isDuplicateNotification = (key) => {
    const now = Date.now()
    for (const [handled, at] of handledNotifications) {
        if (now - at > NOTIFICATION_DEDUPE_WINDOW) handledNotifications.delete(handled)
    }
    if (handledNotifications.has(key)) return true
    handledNotifications.set(key, now)
    return false
}

// 冷启动 initialRoute 是 BottomTabs。Advertisement 仍可能作为中间页，热启动则立刻通过。
const BOOTSTRAP_ROUTE_NAMES = new Set(['Advertisement'])

const waitForNavigationReady = async () => {
    const deadline = Date.now() + NAVIGATION_READY_TIMEOUT
    while (Date.now() < deadline) {
        // getCurrentRoute 取的是最内层聚焦路由：落到 BottomTabs 之后变成具体 tab
        if (
            navigationRef.isReady() &&
            !BOOTSTRAP_ROUTE_NAMES.has(navigationRef.getCurrentRoute()?.name)
        ) {
            return true
        }
        await wait(NAVIGATION_READY_INTERVAL)
    }
    return false
}

// App 存活时点通知，目标页往往就是当前页（上一条通知刚跳过去），此时：
// 1. navigation.navigate 的「同名同参数直接 return」保护会把这次跳转整个吞掉；
// 2. 即使参数不同，react-navigation 的 navigate 也不会新开一屏，而是回退到栈里已有的那一屏。
// 两者叠加的表现就是「杀掉进程点通知能进，App 开着点通知没反应」。
// 通知跳转是用户的显式动作，落在同一个路由名上时统一改成 push，保证每次点击都真的产生一屏。
const notificationNavigator = {
    navigate: (name, params) => {
        if (navigationRef.getCurrentRoute()?.name === name) {
            navigation.push(name, params)
            return
        }
        navigation.navigate(name, params)
    },
}

/**
 * 通知点击跳转：extras.click_link 复用 banner 的链接协议
 * app://navigate/RouteName?a=1 走原生路由，https:// 走 App 内 WebView
 */
const openNotificationClickLink = async (result) => {
    const clickLink = result?.extras?.click_link
    if (!clickLink) return

    if (isDuplicateNotification(result?.messageID || clickLink)) return

    if (!(await waitForNavigationReady())) {
        console.warn('[jpush] navigation 未就绪，click_link 丢弃:', clickLink)
        return
    }

    try {
        const parsed = await openBannerLink({
            linkUrl: clickLink,
            navigation: notificationNavigator,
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

/**
 * 清角标。iOS 要清三处，少一处就会表现成「已经点开读过了，提示还在」：
 *   1. MTPush 服务端保存的 badge 基线 —— EngageLab 后台按用户累加（推送里常配 badge:"+1"），
 *      不归零的话下一条推送会接着旧值继续加，本地怎么清都会被下一条打回来；
 *   2. 本地 applicationIconBadgeNumber —— 桌面图标右上角那个数字；
 *   3. 通知中心里已送达的条目 —— iOS 点击只移除被点的那一条，同一批的其它条会一直留着。
 * Android 的角标只有华为/荣耀认，dismiss 则会清通知栏，两端都调没有副作用。
 */
const clearPushBadge = async ({ dismissDelivered = false } = {}) => {
    if (Platform.OS === 'ios') {
        try {
            MTPush.setBadge({ badge: 0, appBadge: 0 })
        } catch (error) {
            console.warn('[jpush] setBadge failed:', error?.message || error)
        }
    }
    try {
        await Notifications.setBadgeCountAsync(0)
        if (dismissDelivered) await Notifications.dismissAllNotificationsAsync()
    } catch (error) {
        console.warn('[jpush] clear badge failed:', error?.message || error)
    }
}

const onNotificationEvent = (result) => {
    console.log('[jpush] notification event:', result)
    // notificationEventType: notificationArrived | notificationOpened | notificationDismissed
    if (result?.notificationEventType !== 'notificationOpened') return
    // 清角标要放在 openNotificationClickLink 之外：后者没有 click_link 会直接 return，
    // 而「点开读过了」跟这条推送带不带跳转链接无关，不能被那个 early return 带走。
    // 同一次点击会重复投递（见 isDuplicateNotification 的注释），重复清是幂等的。
    clearPushBadge({ dismissDelivered: true })
    openNotificationClickLink(result)
}

const onCustomMessageEvent = (result) => {
    console.log('[jpush] custom message:', result)
}

// mtpush-react-native 原生侧每个回调都会同时打 legacy 通道（MTPushHelper.sendEvent →
// RCTDeviceEventEmitter），事件名就是 index.js 里的那组常量。__DEV__ 下全订一遍，
// 用来区分两种完全不同的故障：
//   - 有 [jpush][raw] 输出 → SDK 收到了消息，是 JS 这边的分发/过滤把它丢了
//   - 一条都没有         → 这条通知根本不是 EngageLab 投的（例如 Firebase 控制台
//                          直接下发 notification 载荷，由 FCM 自己弹出并显示启动图标）
const MTPUSH_ALL_LEGACY_EVENTS = [
    'ConnectEvent',
    'NotificationEvent',
    'LocalNotificationEvent',
    'CustomMessageEvent',
    'TagAliasEvent',
    'MobileNumberEvent',
    'InappMessageEvent',
    'NotiInappMessageEvent',
    'PlatformTokenEvent',
    'VoipMessageEvent',
]

const subscribeRawEventProbe = () => {
    if (!__DEV__) return
    MTPUSH_ALL_LEGACY_EVENTS.forEach((eventName) => {
        DeviceEventEmitter.addListener(eventName, (payload) => {
            console.log(`[jpush][raw] ${eventName}:`, JSON.stringify(payload))
        })
    })
}

// 另一路展示方：expo-notifications。它的 ExpoFirebaseMessagingService 也注册了
// com.google.firebase.MESSAGING_EVENT，而 gluestack-ui-provider 里的
// setNotificationHandler（shouldShowBanner）会让它在前台把通知画出来。
// 如果是它收下的，MTPush 侧永远不会有事件 —— 而 useNotifications.js（唯一注册
// addNotificationResponseReceivedListener 的地方）从未被挂载，所以点击也无人处理。
// 这里只做判定并打印原始 payload，确认后再决定是改发送端还是在 App 侧接管。
const subscribeExpoNotificationProbe = () => {
    if (!__DEV__) return
    Notifications.addNotificationReceivedListener((notification) => {
        console.log('[jpush][expo] received:', JSON.stringify(notification?.request?.content))
    })
    Notifications.addNotificationResponseReceivedListener((response) => {
        console.log(
            '[jpush][expo] tapped:',
            JSON.stringify(response?.notification?.request?.content),
        )
    })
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

/** 等系统权限框消失后 App 回到前台；超时兜底，避免一直卡住 */
const waitUntilAppActive = (timeoutMs) => {
    if (AppState.currentState === 'active') return Promise.resolve()

    return new Promise((resolve) => {
        let settled = false
        const finish = () => {
            if (settled) return
            settled = true
            subscription.remove()
            clearTimeout(timer)
            resolve()
        }

        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') finish()
        })
        const timer = setTimeout(finish, timeoutMs)
    })
}

/**
 * 错开 iOS 网络权限框和通知权限框：
 * 不关心网络是否可用，只等网络框出现并被点掉（或确认它不会出现）。
 */
const waitForIosPermissionGap = async () => {
    const NETWORK_ALERT_APPEAR_MS = 2000
    const NETWORK_ALERT_DISMISS_MS = 60 * 1000

    if (AppState.currentState !== 'active') {
        await waitUntilAppActive(NETWORK_ALERT_DISMISS_MS)
        return
    }

    const networkAlertAppeared = await new Promise((resolve) => {
        let settled = false
        const finish = (appeared) => {
            if (settled) return
            settled = true
            subscription.remove()
            clearTimeout(timer)
            resolve(appeared)
        }

        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'inactive' || nextState === 'background') finish(true)
        })
        const timer = setTimeout(() => finish(false), NETWORK_ALERT_APPEAR_MS)
    })

    if (networkAlertAppeared) {
        await waitUntilAppActive(NETWORK_ALERT_DISMISS_MS)
    }
}

/** 首次安装未询问过通知权限时：等网络框过完再弹通知。已授权/已拒绝不会再弹。 */
const requestIosNotificationPermissionSequenced = async () => {
    if (Platform.OS !== 'ios') return
    try {
        const { status } = await Notifications.getPermissionsAsync()
        if (status !== 'undetermined') return
        await waitForIosPermissionGap()
        await Notifications.requestPermissionsAsync()
    } catch (error) {
        console.warn('[jpush] request iOS notification permission failed:', error)
    }
}

/**
 * 进项目时调用一次（组件挂载后，保证通知点击事件回调正常）
 * 只有登录用户才开推送：未登录时不初始化 SDK，并把上一次登录遗留的通道关掉
 */
export const initJPush = async () => {
    if (isInitialized) return

    // 未登录也要申请一次系统通知权限；等网络框结束后再弹，避免叠框。
    // 已询问过则 request 是空操作。SDK 初始化仍只在登录后走。
    await requestIosNotificationPermissionSequenced()

    if (!(await hasLoginToken())) {
        console.log('[jpush] 未登录，跳过初始化')
        // Android 的 stopPush 是持久化的，这里重复调不会有副作用；
        // iOS 上一轮登出已经 unregister 过，这次再兜一次防止中途装了新版本
        await stopPushDelivery()
        return
    }

    // iOS 模拟器无法完成 APNs 设备注册，MTPush 不会返回 registrationID。
    // 提前跳过可以避免无意义的长连接重试；推送功能请在真实 iPhone 上验证。
    if (Platform.OS === 'ios' && !Device.isDevice) {
        console.log('[jpush] iOS 模拟器不支持推送注册，跳过初始化')
        return
    }

    isInitialized = true

    try {
        MTPush.setLoggerEnable(__DEV__)

        // 监听必须在 init 之前注册：两端的 init 都会把冷启动缓存的 notificationOpened
        // 立刻补发一次（Android 读 NOTIFICATION_BUNDLE，iOS 读 RCTMTPushEventQueue），
        // 原生事件不做缓冲，注册晚了这条事件就永远收不到
        MTPush.addConnectEventListener(onConnectEvent)
        MTPush.addNotificationListener(onNotificationEvent)
        MTPush.addCustomMessageListener(onCustomMessageEvent)

        // MTPushModuleReceiver.onNotificationArrived 会按 n_style 分流：
        //     if (message.getStyle() != 1) → NotificationEvent
        //     else                         → LocalNotificationEvent
        // 后端下发 n_style=1 时到达事件只走 local 通道，只订 NotificationEvent 就完全收不到
        //（连日志都没有）。onNotificationClicked 没有这个分支，所以会出现「点得动但收不到到达」。
        // 两个通道都订上，openNotificationClickLink 按 messageID 去重，重复投递无副作用。
        MTPush.addLocalNotificationListener(onNotificationEvent)

        // 新架构（newArchEnabled）下 addNotificationListener 订阅的是 TurboModule 通道
        // （MTPushEventModule.onNotification），但插件的冷启动补发只发了 legacy 通道：
        // MTPushModule.init() 读到 NOTIFICATION_BUNDLE 后仅调 MTPushHelper.sendEvent
        // （RCTDeviceEventEmitter），漏了其他回调都会配套调用的 emitNotificationEvent，
        // 且失败被 MTLogger 吞掉。结果就是进程被杀后点通知，click_link 静默丢失。
        // 这里补订 legacy 通道兜底；openNotificationClickLink 按 messageID 去重，重复投递无副作用。
        if (Platform.OS === 'android') {
            DeviceEventEmitter.addListener(MTPUSH_LEGACY_NOTIFICATION_EVENT, onNotificationEvent)
            DeviceEventEmitter.addListener(
                MTPUSH_LEGACY_LOCAL_NOTIFICATION_EVENT,
                onNotificationEvent,
            )
            subscribeRawEventProbe()
        }
        subscribeExpoNotificationProbe()

        // 看到这一行才说明监听真的挂上了；只看到 bind 相关日志说明走的是
        // enableJPushForUser 的 isInitialized 分支，initJPush 的监听注册没跑到
        console.log('[jpush] listeners registered')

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
                    // 原生 setupWithConfig 参数不全会静默 return，这里显式记一笔便于排查
                    console.error(
                        '[jpush] MTPUSH_APP_KEY 缺失或为占位值，SDK 不会初始化:',
                        appKey,
                        '（检查 eas.json 该 profile 的 env）',
                    )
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
            console.error('[jpush] MTPush.init failed:', error?.message || String(error))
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

        // 上一次登出关掉的通道要在这里打开，否则 Android 重启后依然是停推状态
        await resumePushDelivery()

        // 只在点击通知时清角标是不够的：用户从桌面直接进 App（而不是点通知进来）
        // 角标依然挂着，看起来就是「读过了还不消失」。回到前台就归零。
        // 这里不 dismiss 通知中心的条目——用户只是切回 App，不代表已经读完那几条。
        clearPushBadge()
        AppState.addEventListener('change', (state) => {
            if (state === 'active') clearPushBadge()
        })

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

/**
 * 登录/注册成功后调用（token 写入 AsyncStorage 之后）
 * 首次登录走完整初始化，同一会话内再次登录只需恢复通道并重新绑定用户
 */
export const enableJPushForUser = async () => {
    if (!isInitialized) {
        await initJPush()
        return
    }

    await resumePushDelivery()
    await bindJPushDevice({ force: true })
}
