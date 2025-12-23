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

export default ({ config }) => {
    return {
        ...config,

        name: getAppName(),
        slug: 'msx-exchange',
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
            infoPlist: {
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

                NSFaceIDUsageDescription:
                    'MSX uses Face ID to help you securely authenticate and protect your account.',
            },
            // 仅生产环境使用 production 推送证书
            entitlements: {
                'aps-environment': IS_PROD ? 'production' : 'development',
            },
            buildNumber: '4',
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
            [
                'expo-image-picker',
                {
                    photosPermission: 'Allow MSX to access your photos.',
                    cameraPermission: 'Allow MSX to use the camera to take photos.',
                },
            ],
            ['expo-dev-client', { addGeneratedScheme: false }],
            ['expo-local-authentication', { faceIDPermission: 'Allow MSX to use Face ID.' }],
            [
                'expo-media-library',
                {
                    photosPermission: 'Allow MSX to access your photos.',
                    savePhotosPermission: 'Allow MSX to save photos.',
                    isAccessMediaLocationEnabled: false,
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
                    cameraPermissionText: 'MSX needs access to your Camera.',
                    enableMicrophonePermission: false,
                    enableCodeScanner: true,
                    microphonePermissionText: 'MSX needs access to your Microphone.',
                },
            ],
            ['expo-localization'],
        ],

        extra: {
            ...config?.extra,
            eas: {
                projectId: 'ae6c4a00-6d63-461b-944d-e7e5f17a9540',
            },
            APP_VARIANT: VARIANT, // 若你需要在 app 里读取
        },

        updates: {
            enabled: true,
            url: 'https://u.expo.dev/ae6c4a00-6d63-461b-944d-e7e5f17a9540',
            fallbackToCacheTimeout: 0,
        },

        runtimeVersion: `${pkg.version}-${VARIANT}`,

        owner: 'msx-exchange',
    }
}
