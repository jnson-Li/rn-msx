// app.config.js
import pkg from './package.json'
const VARIANT = process.env.EXPO_PUBLIC_APP_VARIANT ?? 'development'
const IS_DEV = VARIANT === 'development'
const IS_PREVIEW_DEV = VARIANT === 'preview-dev'
const IS_PREVIEW_PRO = VARIANT === 'preview-pro'
const IS_PROD = VARIANT === 'production'

const getUniqueIdentifier = () => {
    if (IS_DEV) return 'com.mystks.mystksdev'
    if (IS_PREVIEW_DEV) return 'com.mystks.preview'
    if (IS_PREVIEW_PRO) return 'com.stonks.prepro'
    return 'com.msx.exapp'
}

const getAppName = () => {
    if (IS_DEV) return 'MSX(Dev)'
    if (IS_PREVIEW_DEV) return 'MSX(PreDev)'
    if (IS_PREVIEW_PRO) return 'MSX(PrePro)'
    return 'MSX'
}

const getGoogleServicesFileIOS = () => {
    if (IS_DEV) return './assets/GoogleService-Info-dev.plist'
    if (IS_PREVIEW_DEV) return './assets/GoogleService-Info-pre.plist'
    if (IS_PREVIEW_PRO) return './assets/GoogleService-Info-pre-pro.plist'
    return './assets/GoogleService-Info-pro.plist'
}

export default ({ config }) => {
    return {
        ...config,

        name: getAppName(),
        slug: 'msxreactnative',
        version: pkg.version,
        orientation: 'portrait',
        userInterfaceStyle: 'automatic',
        newArchEnabled: true,
        icon: './assets/iconbg.png',
        scheme: IS_DEV ? 'msx-dev' : 'msx',
        installer: 'yarn',

        ios: {
            ...config?.ios,
            bundleIdentifier: getUniqueIdentifier(),
            supportsTablet: true,
            googleServicesFile: getGoogleServicesFileIOS(),
            infoPlist: {
                ITSAppUsesNonExemptEncryption: false,
            },
            // 仅生产环境使用 production 推送证书
            entitlements: {
                'aps-environment': IS_PROD ? 'production' : 'development',
            },
            buildNumber: '2',
        },

        android: {
            ...config?.android,
            package: getUniqueIdentifier(),
            googleServicesFile: './assets/google-services.json',
            edgeToEdgeEnabled: true,
            permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
            splash: {
                image: './assets/iconbg.png',
                resizeMode: 'contain',
                backgroundColor: '#ffffff',
                dark: {
                    image: './assets/iconbg.png',
                    resizeMode: 'contain',
                    backgroundColor: '#000000',
                },
            },
            versionCode: 2,
        },

        web: {
            favicon: './assets/iconbg.png',
            bundler: 'metro',
        },

        plugins: [
            'expo-background-task',
            'expo-web-browser',
            '@react-native-firebase/app',
            '@react-native-firebase/crashlytics',
            ['expo-build-properties', { ios: { useFrameworks: 'static' } }],
            [
                'expo-image-picker',
                {
                    photosPermission: 'Allow MyStonks to access your photos.',
                    cameraPermission: 'Allow MyStonks to use the camera to take photos.',
                },
            ],
            ['expo-dev-client', { addGeneratedScheme: false }],
            ['expo-local-authentication', { faceIDPermission: 'Allow MyStonks to use Face ID.' }],
            [
                'expo-media-library',
                {
                    photosPermission: 'Allow MyStonks to access your photos.',
                    savePhotosPermission: 'Allow MyStonks to save photos.',
                    isAccessMediaLocationEnabled: true,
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
                'react-native-vision-camera',
                {
                    cameraPermissionText: 'MyStonks needs access to your Camera.',
                    enableMicrophonePermission: true,
                    enableCodeScanner: true,
                    microphonePermissionText: 'MyStonks needs access to your Microphone.',
                },
            ],
            ['expo-localization'],
        ],

        extra: {
            ...config?.extra,
            eas: {
                projectId: '32fcdd45-03db-4e48-9dfa-999bef44bc55',
            },
            APP_VARIANT: VARIANT, // 若你需要在 app 里读取
        },

        updates: {
            enabled: true,
            url: 'https://u.expo.dev/32fcdd45-03db-4e48-9dfa-999bef44bc55',
            fallbackToCacheTimeout: 0,
        },

        runtimeVersion: `${pkg.version}-${VARIANT}`,

        owner: 'mystonks',
    }
}
