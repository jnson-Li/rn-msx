const fs = require('fs')
const path = require('path')
const { withDangerousMod } = require('@expo/config-plugins')

// 一条 FCM 消息只会派发给一个 service。本项目里抢 com.google.firebase.MESSAGING_EVENT 的有三个：
//     com.dac.pre.IntercomFirebaseMessagingService                              priority=10
//     com.engagelab.privates.push.platform.google.callback.MTGoogleCallback     priority=0
//     expo.modules.notifications.service.ExpoFirebaseMessagingService           priority=-1
//
// Intercom 的 config plugin（@intercom/intercom-react-native 的 withAndroidPushNotifications）
// 会在 app 包名下生成 IntercomFirebaseMessagingService.kt，让它继承 ExpoFirebaseMessagingService，
// 并以 android:priority="10" 注册 —— 于是所有推送都先进 Intercom 这个类，它判断不是 Intercom
// 消息后直接 super.onMessageReceived()，也就是把消息交给 expo-notifications。
// 结果 EngageLab 的 MTGoogleCallback 永远收不到消息，data 里的 MTMessageExtra
//（加密着 title / n_extras / n_small_icon / n_style 等字段）没人解密，表现为三件事：
//     1. 通知能弹出，但小图标退回启动图标（一块纯色方块），mtpush_notification_icon 完全不生效
//     2. JS 侧收不到任何 MTPush 事件（addNotificationListener / legacy 通道都没有）
//     3. 点击拿不到 extras.click_link，不跳转
//
// Intercom 插件自带的冲突检测（hasExistingFcmService）只扫 app 自己的 AndroidManifest，
// 而 MTGoogleCallback 是从 AAR 的 library manifest 合并进来的，扫不到，所以它不会警告就占了 10。
//
// 这里在 Intercom 写完文件之后把它覆盖掉，补上 EngageLab 分支，转发方式与 MTGoogleCallback
// 自己的实现一致（onCreate 里 new MTGoogleCallbackImp(this)，再逐个 try/catch 委托）。
//
// ⚠ config plugin 的 mod 是「数组里越靠后越先执行」（withMod 先跑 action 再调 nextMod），
//   所以本插件必须注册在 '@intercom/intercom-react-native' 之前，才能在它之后运行。

const SERVICE_CLASS_NAME = 'IntercomFirebaseMessagingService'
const INTERCOM_PACKAGE = '@intercom/intercom-react-native'

const buildServiceSource = (packageName, baseClass, baseImport) => `package ${packageName}

import android.util.Log
import com.engagelab.privates.push.platform.google.callback.MTGoogleCallbackImp
import com.google.firebase.messaging.RemoteMessage
import com.intercom.reactnative.IntercomModule
${baseImport}

// 由 plugins/withMtpushFcmBridge.js 生成，请勿手改（prebuild 会覆盖）。
class ${SERVICE_CLASS_NAME} : ${baseClass}() {

    private var engagelab: MTGoogleCallbackImp? = null

    override fun onCreate() {
        super.onCreate()
        // 构造失败不能让 onCreate 抛出：service 起不来的话这条 FCM 消息直接没人处理，
        // 通知会彻底不显示（比接管之前更糟）。失败就置 null，走下面的 super 兜底。
        engagelab = try {
            val imp = MTGoogleCallbackImp(this)
            Log.i(TAG, "probe: engagelab init ok")
            imp
        } catch (t: Throwable) {
            Log.w(TAG, "probe: engagelab init FAILED, falling back to super", t)
            null
        }
    }

    override fun onNewToken(refreshedToken: String) {
        IntercomModule.sendTokenToIntercom(application, refreshedToken)
        try {
            engagelab?.onNewToken(refreshedToken)
        } catch (t: Throwable) {
            Log.w(TAG, "engagelab onNewToken failed: " + t.message)
        }
        super.onNewToken(refreshedToken)
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        // 诊断用：release 下 console.* 被 transform-remove-console 删光、__DEV__ 也是 false，
        // 只有原生 Log 能留下来（R8 默认不裁 android.util.Log）。
        // adb logcat -s IntercomFirebaseMessagingService 就能看到整条链路停在哪。
        Log.i(
            TAG,
            "probe: onMessageReceived keys=" + remoteMessage.data.keys +
                " hasDelegate=" + (engagelab != null) +
                " notification=" + (remoteMessage.notification != null)
        )

        if (IntercomModule.isIntercomPush(remoteMessage)) {
            Log.i(TAG, "probe: routed to intercom")
            IntercomModule.handleRemotePushMessage(application, remoteMessage)
            return
        }

        // EngageLab 把整条通知加密在 MTMessageExtra 里（老版本叫 JMessageExtra），
        // 只有 MTGoogleCallbackImp 能解，交给它之后 SDK 才会自己构建通知并回调 JS。
        //
        // ⚠ 这里必须先判空再 return：之前写成「engagelab?.onMessageReceived(...) 紧跟 return」，
        //   engagelab 为 null 时安全调用什么都不做、return 却照常执行，
        //   于是每条 EngageLab 推送都被静默吞掉，通知一条都不显示。
        //   任何一步失败都要落到 super（即接管之前的行为：expo-notifications 至少能弹出来）。
        if (isEngagelabPush(remoteMessage)) {
            val delegate = engagelab
            if (delegate == null) {
                Log.w(TAG, "engagelab delegate unavailable, falling back to super")
            } else {
                try {
                    delegate.onMessageReceived(remoteMessage)
                    // 走到这里说明 SDK 没抛异常。如果 logcat 有这行、通知栏却什么都没有，
                    // 那问题就在 SDK 内部（解密/建通知/post 某一步静默失败），与本桥接无关。
                    Log.i(TAG, "probe: engagelab delegate returned without throwing")
                    return
                } catch (t: Throwable) {
                    Log.w(TAG, "probe: engagelab onMessageReceived THREW, falling back to super", t)
                }
            }
        }

        Log.i(TAG, "probe: falling through to super (expo-notifications)")
        super.onMessageReceived(remoteMessage)
    }

    private fun isEngagelabPush(remoteMessage: RemoteMessage): Boolean {
        val data = remoteMessage.data
        return data.containsKey("MTMessageExtra") || data.containsKey("JMessageExtra")
    }

    companion object {
        private const val TAG = "${SERVICE_CLASS_NAME}"
    }
}
`

// mtpush-react-native 是用 implementation 引的 EngageLab AAR，implementation 不会传递给消费者，
// 所以生成到 app 模块里的这个 service 编译时看不到 MTGoogleCallbackImp
//（原始报错：Unresolved reference 'MTGoogleCallbackImp'）。
// Intercom 插件为了同样的原因把 firebase-messaging 补进了 app/build.gradle，这里照做。
// 版本号从 mtpush-react-native 的 build.gradle 读，避免和它对不上。
const ENGAGELAB_ARTIFACTS = ['com.engagelab:engagelab', 'com.engagelab.plugin:google']
const FALLBACK_ENGAGELAB_VERSION = '5.4.2'

const resolveEngagelabVersion = (projectRoot) => {
    try {
        const nativeBuildGradle = fs.readFileSync(
            path.join(
                projectRoot,
                'node_modules',
                'mtpush-react-native',
                'android',
                'build.gradle',
            ),
            'utf-8',
        )
        const match = nativeBuildGradle.match(/com\.engagelab\.plugin:google:([\d.]+)/)
        return match ? match[1] : FALLBACK_ENGAGELAB_VERSION
    } catch {
        return FALLBACK_ENGAGELAB_VERSION
    }
}

const addEngagelabToAppGradle = (platformProjectRoot, projectRoot) => {
    const buildGradlePath = path.join(platformProjectRoot, 'app', 'build.gradle')
    let contents = fs.readFileSync(buildGradlePath, 'utf-8')

    const version = resolveEngagelabVersion(projectRoot)
    const missing = ENGAGELAB_ARTIFACTS.filter((artifact) => !contents.includes(artifact))
    if (missing.length === 0) return

    const lines = missing
        .map((artifact) => `    implementation("${artifact}:${version}")`)
        .join('\n')
    const patched = contents.replace(/dependencies\s*\{/, `dependencies {\n${lines}`)
    if (patched === contents) {
        throw new Error(`[withMtpushFcmBridge] 没能在 ${buildGradlePath} 里找到 dependencies 块`)
    }

    fs.writeFileSync(buildGradlePath, patched, 'utf-8')
}

const hasIntercomDependency = (projectRoot) => {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf-8'))
        return Boolean(
            pkg.dependencies?.[INTERCOM_PACKAGE] || pkg.devDependencies?.[INTERCOM_PACKAGE],
        )
    } catch {
        return false
    }
}

module.exports = function withMtpushFcmBridge(config) {
    return withDangerousMod(config, [
        'android',
        (config) => {
            const packageName = config.android?.package
            if (!packageName) {
                throw new Error('[withMtpushFcmBridge] android.package 未配置')
            }

            const serviceFile = path.join(
                config.modRequest.platformProjectRoot,
                'app',
                'src',
                'main',
                'java',
                ...packageName.split('.'),
                `${SERVICE_CLASS_NAME}.kt`,
            )

            if (!fs.existsSync(serviceFile)) {
                // 没装 Intercom 就没人抢 priority=10，MTGoogleCallback 天然生效，不用补
                if (!hasIntercomDependency(config.modRequest.projectRoot)) return config

                // 装了 Intercom 却没看到文件，只可能是执行顺序反了（本插件跑在了它前面），
                // 静默跳过会让推送重新坏掉且极难查，所以直接失败
                throw new Error(
                    `[withMtpushFcmBridge] 找不到 ${serviceFile}。` +
                        `本插件必须注册在 '${INTERCOM_PACKAGE}' 之前（plugins 数组里越靠后越先执行）。`,
                )
            }

            // 保持和 Intercom 生成时一致的父类：装了 expo-notifications 它会继承
            // ExpoFirebaseMessagingService，否则继承 FirebaseMessagingService
            const existing = fs.readFileSync(serviceFile, 'utf-8')
            const usesExpoBase = existing.includes('ExpoFirebaseMessagingService')
            const baseClass = usesExpoBase
                ? 'ExpoFirebaseMessagingService'
                : 'FirebaseMessagingService'
            const baseImport = usesExpoBase
                ? 'import expo.modules.notifications.service.ExpoFirebaseMessagingService'
                : 'import com.google.firebase.messaging.FirebaseMessagingService'

            fs.writeFileSync(
                serviceFile,
                buildServiceSource(packageName, baseClass, baseImport),
                'utf-8',
            )

            addEngagelabToAppGradle(
                config.modRequest.platformProjectRoot,
                config.modRequest.projectRoot,
            )

            return config
        },
    ])
}
