// app.config.js
import pkg from './package.json'

const BUILD_PROFILE = process.env.EAS_BUILD_PROFILE
const PROFILE_FALLBACKS = {
    'test-ios': {
        configProfile: 'local',
        variant: 'test-ios',
    },
}
const profileFallback = PROFILE_FALLBACKS[BUILD_PROFILE] ?? {}
const CONFIG_PROFILE =
    process.env.APP_CONFIG_PROFILE ??
    process.env.EXPO_PUBLIC_APP_CONFIG_PROFILE ??
    profileFallback.configProfile ??
    'local'
const VARIANT =
    process.env.APP_VARIANT ??
    process.env.EXPO_PUBLIC_APP_VARIANT ??
    profileFallback.variant ??
    'production'
const IS_DEV = VARIANT === 'development'
const IS_PREVIEW_DEV = VARIANT === 'preview-dev'
const IS_PREVIEW_PRE = VARIANT === 'preview-pre'
const IS_PREVIEW_PRO = VARIANT === 'preview-pro'
const IS_TEST_IOS = VARIANT === 'test-ios'
const IS_PROD = VARIANT === 'production'
// iOS APNs 环境跟随「签名/分发方式」而非后端环境：
// - development（dev client，开发签名）走 sandbox；
// - preview-dev / preview-pro（Ad Hoc）、test-ios（TestFlight）、production（App Store）
//   均为分发签名，必须用「生产」APNs，否则设备 token 收不到商店/内测推送。
// 因此除 development 外一律 production（preview-dev 与 test-ios 一致）。
const IS_APNS_PROD = !IS_DEV

const CONFIG_BY_PROFILE = {
    local: {
        slug: 'mystksreactnative',
        scheme: 'mystonks',
        owner: 'mystonks',
        projectId: '32fcdd45-03db-4e48-9dfa-999bef44bc55',
        updatesUrl: 'https://u.expo.dev/32fcdd45-03db-4e48-9dfa-999bef44bc55',
        iosPackageID: 'com.dac.thuan',
        androidPackageID: 'com.dac.thuan',
        app_name: 'Dac Thuan',
    },
    store: {
        slug: 'msx-exchange',
        scheme: 'msxexapp',
        owner: 'msx-exchange',
        projectId: 'ae6c4a00-6d63-461b-944d-e7e5f17a9540',
        updatesUrl: 'https://u.expo.dev/ae6c4a00-6d63-461b-944d-e7e5f17a9540',
        iosPackageID: 'com.msx.msxexapp',
        androidPackageID: 'com.msx.exapp',
        app_name: 'MSX',
    },
}

const resolvedConfigProfile = CONFIG_PROFILE in CONFIG_BY_PROFILE ? CONFIG_PROFILE : 'store'
const appProfile = CONFIG_BY_PROFILE[resolvedConfigProfile]

const getUniqueIdentifier = () => {
    if (IS_DEV) return 'com.dac.dev'
    if (IS_PREVIEW_DEV) return 'com.dac.dev'
    if (IS_PREVIEW_PRE) return 'com.dac.pre'
    if (IS_PREVIEW_PRO) return 'com.dac.prepro'
    return appProfile.iosPackageID
}

const getAndroidIdentifier = () => {
    if (IS_DEV) return 'com.dac.dev'
    if (IS_PREVIEW_DEV) return 'com.dac.dev'
    if (IS_PREVIEW_PRE) return 'com.dac.pre'
    if (IS_PREVIEW_PRO) return 'com.dac.prepro'
    return appProfile.androidPackageID
}

const getAppName = () => {
    if (IS_DEV) return 'Dac Thuan DEV'
    if (IS_PREVIEW_DEV) return 'Dac Thuan TEST'
    if (IS_PREVIEW_PRE) return 'Dac Thuan PRE'
    if (IS_PREVIEW_PRO) return 'Dac Thuan PRO'
    return appProfile.app_name
}

const getPasskeyDomain = () => {
    // 通行密钥域名必须与该构建实际访问的后端(WebAuthn RP)域名一致，
    // 否则 iOS 关联域校验失败：ERR_PASSKEY_REQUEST_FAILED (1004)。
    // dev / preview-dev / preview-pre / test-ios 均走 testv2.test9529.xyz 后端。
    if (IS_DEV || IS_PREVIEW_DEV || IS_PREVIEW_PRE || IS_TEST_IOS) return 'test.test9529.xyz'
    return 'msx.com'
}

const ANDROID_ABI_FILTERS = IS_DEV ? ['arm64-v8a', 'x86_64'] : ['arm64-v8a']

console.log('[APP NAME] >', getAppName())
console.log('[IOS PACKAGE ID] >', getUniqueIdentifier())
console.log('[ANDROID PACKAGE ID] >', getAndroidIdentifier())
console.log('[APP KEY] >', process.env.MTPUSH_APP_KEY)
export default ({ config }) => {
    return {
        ...config,

        jsEngine: 'hermes',
        name: getAppName(),
        version: pkg.version,
        slug: appProfile.slug,
        orientation: 'portrait',
        userInterfaceStyle: 'automatic',
        newArchEnabled: true,
        icon: './assets/iconbg.png',
        scheme: appProfile.scheme,
        installer: 'yarn',

        ios: {
            ...config?.ios,
            buildNumber: pkg.buildNumber,
            bundleIdentifier: getUniqueIdentifier(),
            supportsTablet: false,
            associatedDomains: [`webcredentials:${getPasskeyDomain()}`],
            infoPlist: {
                ...config?.ios?.infoPlist,
                // 让 iOS 系统 UI(粘贴/自动填充菜单、键盘等)跟随设备语言本地化。
                // 这些是原生 Info.plist 键，必须放在 infoPlist 下才会写入，
                // 直接放在 ios 顶层会被 Expo prebuild 忽略。
                CFBundleAllowMixedLocalizations: true,
                CFBundleLocalizations: ['en', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'ru'],
                LSApplicationQueriesSchemes: [
                    ...new Set([
                        ...(config?.ios?.infoPlist?.LSApplicationQueriesSchemes ?? []),
                        'twitter',
                    ]),
                ],
                ITSAppUsesNonExemptEncryption: false,

                NSLocationWhenInUseUsageDescription:
                    'MSX uses location information only while the app is in use to enhance security verification and media metadata handling.',

                NSCameraUsageDescription:
                    'MSX requires camera access for identity verification, scanning, and security features.',

                NSPhotoLibraryUsageDescription:
                    'MSX needs access to your photo library to upload images when you choose to.',

                NSPhotoLibraryAddUsageDescription:
                    'MSX needs permission to save images to your photo library.',

                NSMicrophoneUsageDescription:
                    'MSX requires microphone access when using camera-related features.',

                NSCalendarsUsageDescription:
                    'MSX needs calendar access to add event reminders you choose to save.',
                NSCalendarsFullAccessUsageDescription:
                    'MSX needs calendar access to add event reminders you choose to save.',
                NSRemindersUsageDescription:
                    'MSX needs reminders access to save calendar alerts you choose to add.',
                NSRemindersFullAccessUsageDescription:
                    'MSX needs reminders access to save calendar alerts you choose to add.',
            },
            // aps-environment 由 mtpush-react-native 的 config plugin 依据 iosPushEnvironment 注入
            // （见 plugins 配置），此处不再手动声明，避免两处来源漂移。
        },

        android: {
            adaptiveIcon: {
                foregroundImage: './assets/LOGO.png',
                backgroundImage: './assets/LOGObg.png',
                backgroundColor: '#000000',
            },
            package: getAndroidIdentifier(),
            googleServicesFile: './assets/google-services.json',
            // edgeToEdgeEnabled: true,
            permissions: [
                'android.permission.SCHEDULE_EXACT_ALARM',
                'android.permission.READ_CALENDAR',
                'android.permission.WRITE_CALENDAR',
            ],
            blockedPermissions: [
                'android.permission.READ_MEDIA_IMAGES',
                'android.permission.READ_MEDIA_VIDEO',
                'android.permission.READ_EXTERNAL_STORAGE',
            ],

            versionCode: Number(pkg.buildNumber),
        },

        web: {
            favicon: './assets/iconbg.png',
            bundler: 'metro',
        },

        plugins: [
            'expo-background-task',
            'expo-web-browser',
            '@react-native-community/datetimepicker',
            'expo-font',
            'expo-image',
            'expo-sharing',
            [
                'expo-splash-screen',
                {
                    backgroundColor: '#ffffff',
                    image: './src/assets/images/msxLogo.png',
                    imageWidth: 136,
                    resizeMode: 'contain',
                    dark: {
                        image: './src/assets/images/msxLogo_dark.png',
                        backgroundColor: '#000000',
                    },
                },
            ],

            [
                'expo-image-picker',
                {
                    photosPermission:
                        'MSX accesses your photo library so you can select existing photos of your identity documents for KYC identity verification.',
                    cameraPermission:
                        'MSX uses the camera to allow you to take photos of your identity documents for KYC identity verification.',
                },
            ],
            [
                'expo-calendar',
                {
                    calendarPermission:
                        'MSX needs calendar access to add event reminders you choose to save.',
                    remindersPermission:
                        'MSX needs reminders access to save calendar alerts you choose to add.',
                },
            ],
            ['expo-dev-client', { addGeneratedScheme: false }],
            [
                'expo-local-authentication',
                {
                    faceIDPermission:
                        'MSX uses Face ID to let you securely authenticate and protect access to your account.',
                },
            ],

            [
                'expo-build-properties',
                {
                    android: {
                        buildArchs: ANDROID_ABI_FILTERS,
                        ndk: {
                            abiFilters: ANDROID_ABI_FILTERS,
                        },
                        gradleProperties: {
                            reactNativeArchitectures: ANDROID_ABI_FILTERS.join(','),
                        },
                        enableSeparateBuildPerCPUArchitecture: true,
                        enableProguardInReleaseBuilds: true,
                        enableMinifyInReleaseBuilds: true,
                        enableShrinkResourcesInReleaseBuilds: true,
                        // 保留 react-native-device-info 及 GMS 可用性检测相关类，
                        // 否则 release 下被 R8 裁剪，DeviceInfo.hasGms() 误返回 false，
                        // 导致支持通行密钥的设备被错误地引导到 PassKeyUnsupported 页面。
                        extraProguardRules: [
                            '-keep class com.learnium.RNDeviceInfo.** { *; }',
                            '-keep class com.google.android.gms.common.GoogleApiAvailability { *; }',
                            '-keep class com.google.android.gms.common.GoogleApiAvailabilityLight { *; }',
                            '-keep class com.google.android.gms.common.ConnectionResult { *; }',
                            '-dontwarn com.google.android.gms.**',
                            // MTPush/EngageLab 及其厂商通道（华为/荣耀/小米/OPPO/vivo/魅族）：
                            // 这些 SDK 引用只存在于对应厂商 ROM 或可选依赖里的类，编译期不可见，
                            // R8 把 missing class 当硬错误 —— 表现为 :app:minifyReleaseWithR8 失败。
                            // debug 构建（development-pre）不跑 R8，所以只有 release 变体会炸。
                            '-dontwarn com.engagelab.**',
                            // RN 侧的桥接层在 cn.engagelab.**（AndroidManifest 里的
                            // cn.engagelab.plugins.push.receiver.MTUserService 就是这个包），
                            // 上面那条 com.engagelab.** 覆盖不到，补一条免得 release 下被裁。
                            '-dontwarn cn.engagelab.**',
                            '-dontwarn com.huawei.**',
                            '-dontwarn com.hihonor.**',
                            '-dontwarn com.xiaomi.**',
                            '-dontwarn com.heytap.**',
                            '-dontwarn com.vivo.**',
                            '-dontwarn com.meizu.**',
                            '-dontwarn android.telephony.HwTelephonyManager',
                            // 推送 SDK 大量走反射，只加 dontwarn 能编过但 release 包收不到推送
                            '-keep class com.engagelab.** { *; }',
                            '-keep class cn.engagelab.** { *; }',
                            '-keep class com.sdk.** { *; }',
                            '-keep class com.huawei.hms.** { *; }',
                            '-keep class com.hihonor.push.** { *; }',
                            '-keep class com.xiaomi.** { *; }',
                            '-keep class com.heytap.msp.** { *; }',
                            '-keep class com.vivo.push.** { *; }',
                            '-keep class com.meizu.cloud.pushsdk.** { *; }',
                        ].join('\n'),
                    },
                },
            ],
            [
                'expo-notifications',
                {
                    // EngageLab 的推送实际是被 Intercom 的 service 转交给 expo-notifications
                    // 画出来的（见下面 Intercom 那段注释），所以小图标取的是 expo 这一路的配置，
                    // 而不是 withPushNotificationIcon 放进 res 的 mtpush_notification_icon。
                    // 不配 icon 时 expo 回退到启动图标 iconbg.png —— 它 alpha 全满，
                    // 小图标又只认 alpha 通道，于是被涂成一块纯色方块。
                    // 这里直接复用已经生成好的白色剪影（96px，expo 会自己缩放并写入
                    // com.google.firebase.messaging.default_notification_icon）。
                    icon: './assets/notification-icon/drawable-xxxhdpi/mtpush_notification_icon.png',
                    color: '#ffffff',
                    defaultChannel: 'default',
                    enableBackgroundRemoteNotifications: true,
                },
            ],
            [
                'expo-media-library',
                {
                    photosPermission:
                        'MSX accesses your photo library so you can select existing images or save generated share images when you choose to.',
                    savePhotosPermission:
                        'MSX uses your photo library permission to save generated share images when you choose to.',
                    isAccessMediaLocationEnabled: true,
                    preventAutomaticLimitedAccessAlert: true,
                    granularPermissions: [], // 不添加任何 READ_MEDIA_* 权限
                },
            ],
            [
                'react-native-vision-camera',
                {
                    cameraPermissionText:
                        'MSX uses the camera to scan QR codes and barcodes so you can quickly fill in information within the app.',
                    enableMicrophonePermission: false,
                    enableCodeScanner: true,
                },
            ],
            // 必须排在 @intercom/intercom-react-native 之前：config plugin 的 mod 是
            // 「数组里越靠后越先执行」，本插件要在 Intercom 生成 IntercomFirebaseMessagingService.kt
            // 之后才能覆盖它，把 EngageLab 的 FCM 消息转回 MTGoogleCallbackImp。
            //
            // ⚠ 已知：development(debug) 下通知与 click_link 跳转都正常，
            //   preview-dev(release，开了 R8 + shrinkResources) 下通知一条都不弹（100707）。
            //   已排除的原因：com.engagelab.** 被 R8 剥离（有 -keep）、
            //   mtpush_notification_icon 被资源裁剪（APK 里在）、MTGoogleCallback 跨进程（没有 android:process）。
            //   服务里的 Log 是原生 android.util.Log，R8 和 transform-remove-console 都删不掉，
            //   靠 logcat 过滤 IntercomFirebaseMessagingService 定位到底停在哪一步。
            './plugins/withMtpushFcmBridge',
            [
                '@intercom/intercom-react-native',
                {
                    appId: 'xyihzksz',
                    androidApiKey: 'android_sdk-e8f8a621f9651e477ecc9845e5bfcf40bb9de944',
                    iosApiKey: 'ios_sdk-de227013c2120caa4f3bfaf0bb858dc00504611a',
                },
            ],
            ['expo-localization'],
            // 关闭系统导航对比度
            ['expo-navigation-bar', { enforceContrast: false }],
            [
                './plugins/withSumsub',
                {
                    fisherman: false,
                    mrtdReader: false,
                    videoIdent: false,
                    eid: false,
                },
            ],
            ['./plugins/withArm64Only', { abiFilters: ANDROID_ABI_FILTERS }],
            './plugins/withFmtXcode26Fix',
            ['./plugins/withAssetStatements', { domain: getPasskeyDomain() }],
            // 通知栏小图标 mtpush_notification_icon，不放会退回启动图标 → 一块纯色方块
            './plugins/withPushNotificationIcon',
            [
                // EngageLab（极光海外版）推送。1.4.0 起官方自带 config plugin，负责
                // Android manifestPlaceholders + 华为 maven 仓库，以及 iOS aps-environment
                // + AppDelegate（MTPushAppDelegateHelper）注入。appKey 与包名绑定，多 variant
                // 通过环境变量按 profile 覆盖；iOS 运行时仍需 JS 侧 MTPush.init（见 src/utils/jpush.js）。
                'mtpush-react-native',
                {
                    appKey: process.env.MTPUSH_APP_KEY || 'your-mtpush-app-key',
                    channel: process.env.MTPUSH_CHANNEL || 'developer-default',
                    process: ':remote',
                    iosPushEnvironment: IS_APNS_PROD ? 'production' : 'development',
                },
            ],
            './plugins/withMlkitDependenciesFix',
        ],

        extra: {
            ...config?.extra,
            eas: {
                projectId: appProfile.projectId,
            },
            APP_CONFIG_PROFILE: resolvedConfigProfile,
            EXPO_PUBLIC_APP_CONFIG_PROFILE: resolvedConfigProfile,
            // iOS 的 MTPush 初始化在 JS 侧完成（MTPush.init），appKey 通过 extra 下发
            MTPUSH_APP_KEY: process.env.MTPUSH_APP_KEY || 'your-mtpush-app-key',
            MTPUSH_CHANNEL: process.env.MTPUSH_CHANNEL || 'developer-default',
            // APNs 环境（1=生产/0=开发）与上面的 aps-environment 保持同一来源，避免漂移
            MTPUSH_APS_PRODUCTION: IS_APNS_PROD ? 1 : 0,
            APP_VARIANT: VARIANT, // 若你需要在 app 里读取
            EXPO_PUBLIC_APP_VARIANT: VARIANT,
            EXPO_PUBLIC_GEETEST_CAPTCHA_ID: process.env.EXPO_PUBLIC_GEETEST_CAPTCHA_ID,
            EXPO_PUBLIC_ALIYUN_CAPTCHA_PREFIX:
                process.env.EXPO_PUBLIC_ALIYUN_CAPTCHA_PREFIX || '1rc5jje',
            EXPO_PUBLIC_ALIYUN_CAPTCHA_SCENE_ID:
                process.env.EXPO_PUBLIC_ALIYUN_CAPTCHA_SCENE_ID ||
                (IS_PROD ? 'jx6dj16ih' : 'aorlbwu10'),
            EXPO_PUBLIC_ALIYUN_CAPTCHA_REGION:
                process.env.EXPO_PUBLIC_ALIYUN_CAPTCHA_REGION || 'sgp',
        },

        updates: {
            enabled: true,
            url: appProfile.updatesUrl,
            fallbackToCacheTimeout: 0,
        },

        runtimeVersion: `${pkg.version}-${pkg.buildNumber}-${VARIANT}`,

        owner: appProfile.owner,
    }
}
