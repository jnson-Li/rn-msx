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

console.log('[APP NAME] >', getAppName())
console.log('[IOS PACKAGE ID] >', getUniqueIdentifier())
console.log('[ANDROID PACKAGE ID] >', getAndroidIdentifier())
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
            },
            // 仅生产环境使用 production 推送证书
            entitlements: {
                'aps-environment': IS_PROD ? 'production' : 'development',
            },
        },

        android: {
            adaptiveIcon: {
                foregroundImage: './assets/LOGO.png',
                backgroundImage: './assets/LOGObg.png',
                backgroundColor: '#000000',
            },
            package: getAndroidIdentifier(),
            // googleServicesFile: './assets/google-services.json',
            // edgeToEdgeEnabled: true,
            permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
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
                    android: {
                        drawable: {
                            icon: './assets/splash-transparent.xml',
                            darkIcon: './assets/splash-transparent.xml',
                        },
                    },
                    dark: {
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
                        buildArchs: IS_DEV ? ['arm64-v8a', 'x86_64'] : ['arm64-v8a'],
                        ndk: {
                            abiFilters: IS_DEV ? ['arm64-v8a', 'x86_64'] : ['arm64-v8a'],
                        },
                        gradleProperties: {
                            reactNativeArchitectures: IS_DEV ? 'arm64-v8a,x86_64' : 'arm64-v8a',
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
                        ].join('\n'),
                    },
                },
            ],
            [
                'expo-notifications',
                {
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
            ...(IS_DEV ? [] : ['./plugins/withArm64Only']),
            './plugins/withMlkitDependenciesFix',
            ['./plugins/withAssetStatements', { domain: getPasskeyDomain() }],
        ],

        extra: {
            ...config?.extra,
            eas: {
                projectId: appProfile.projectId,
            },
            APP_CONFIG_PROFILE: resolvedConfigProfile,
            EXPO_PUBLIC_APP_CONFIG_PROFILE: resolvedConfigProfile,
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
