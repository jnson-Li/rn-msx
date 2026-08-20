const fs = require('fs')
const path = require('path')
const { withDangerousMod, withAndroidManifest, AndroidConfig } = require('@expo/config-plugins')

// 通知栏小图标。EngageLab/MTPush 是自己构建通知的（FCM 只把消息投递到
// MTGoogleCallback，再交给 SDK 展示），小图标的查找规则写死在
// com.engagelab.privates.push.utils.NotificationUtil：
//     public static final String NOTIFICATION_ICON = "mtpush_notification_icon"
// SDK 用 getIdentifier(name, "drawable", packageName) 找这个 drawable，
// 找不到就退回 applicationInfo.icon（也就是启动图标）。
//
// 而 Android 5.0(API 21) 起，通知小图标只取 alpha 通道：所有非透明像素都会被
// 重绘成一种纯色。启动图标 iconbg.png 是整张不透明的，alpha 全满，于是被涂成
// 一整块实心方块——这就是「只有一个黑色方块」的成因。
//
// 注意：expo-notifications 的 icon 属性并没有写
// com.google.firebase.messaging.default_notification_icon —— 实测生成的 manifest 里
// 只有 default_notification_channel_id 和两条 default_notification_color。那条
// meta-data 只对 FirebaseMessagingService 自建通知生效，MTPush 不读它，
// 所以这里既要单独放 drawable，也要自己补上这条 meta-data（见下面）。
//
// android/ 是 CNG 生成目录（prebuild --clean 会清空），因此图标源文件放在
// assets/notification-icon 下，由这个插件在 prebuild 时拷进 res/。
//
// 图标是「白色剪影 + 透明背景」：取 assets/LOGO.png 的 alpha、按 128 阈值去掉柔和
// 投影、填白后按 24/36/48/72/96 px 导出到 assets/notification-icon/drawable-*。
// 换 logo 时按同样方式重做即可——彩色信息会被丢弃，只有形状（alpha）有意义。

const DRAWABLE_DIRS = [
    'drawable-mdpi',
    'drawable-hdpi',
    'drawable-xhdpi',
    'drawable-xxhdpi',
    'drawable-xxxhdpi',
]

const ICON_FILE_NAME = 'mtpush_notification_icon.png'

// 这个 drawable 只被 SDK 通过 getIdentifier 反射查到，代码和 XML 里都没有静态引用。
// release 构建开了 android.enableShrinkResourcesInReleaseBuilds，资源裁剪的静态分析
// 看不到引用就可能把它删掉（表现和「没放图标」完全一样：又退回启动图标的黑方块）。
// keep.xml 是 AGP 官方的显式保留清单，放进去就不会被裁。
const KEEP_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools"
    tools:keep="@drawable/mtpush_notification_icon" />
`

// 应用被杀死时，带 notification 段的 FCM 消息由 Firebase 自己弹出，
// 根本不会走到 onMessageReceived（也就不会走 withMtpushFcmBridge 转交给 SDK）。
// 这条路径只认 default_notification_icon 这条 meta-data，缺了就退回
// applicationInfo.icon（ic_launcher，alpha 全满）→ 又是一块实心方块。
// 现象是「开着 app 图标正常、杀掉后图标不对」。
//
// 根治要靠后端把 FCM 消息发成 data-only（third_party_channel.fcm.notification_as_message
// = true），让 Firebase 不再自建通知；这条 meta-data 是兜底，保证即使走了
// Firebase 那条路，小图标也还是白色剪影。注意它只修图标，不修点击跳转——
// MTMessageExtra 在这条路径上依然会被丢掉。
const FIREBASE_ICON_META_DATA = 'com.google.firebase.messaging.default_notification_icon'

function withFirebaseNotificationIconMetaData(config) {
    return withAndroidManifest(config, (config) => {
        const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults)
        AndroidConfig.Manifest.addMetaDataItemToMainApplication(
            mainApplication,
            FIREBASE_ICON_META_DATA,
            `@drawable/${ICON_FILE_NAME.replace('.png', '')}`,
            'resource',
        )
        return config
    })
}

module.exports = function withPushNotificationIcon(config, props = {}) {
    const sourceDir = props.sourceDir || './assets/notification-icon'

    config = withFirebaseNotificationIconMetaData(config)

    return withDangerousMod(config, [
        'android',
        (config) => {
            const from = path.resolve(config.modRequest.projectRoot, sourceDir)
            const resRoot = path.join(
                config.modRequest.platformProjectRoot,
                'app',
                'src',
                'main',
                'res',
            )

            for (const density of DRAWABLE_DIRS) {
                const src = path.join(from, density, ICON_FILE_NAME)
                // 宁可构建失败也不要静默退回启动图标（那样又变回黑方块，且很难发现）
                if (!fs.existsSync(src)) {
                    throw new Error(`[withPushNotificationIcon] 找不到通知图标源文件: ${src}`)
                }

                const destDir = path.join(resRoot, density)
                fs.mkdirSync(destDir, { recursive: true })
                fs.copyFileSync(src, path.join(destDir, ICON_FILE_NAME))
            }

            const rawDir = path.join(resRoot, 'raw')
            fs.mkdirSync(rawDir, { recursive: true })
            fs.writeFileSync(path.join(rawDir, 'keep.xml'), KEEP_XML)

            return config
        },
    ])
}
