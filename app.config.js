const IS_DEV = process.env.EXPO_PUBLIC_APP_VARIANT === 'development'
const IS_PREVIEW = process.env.EXPO_PUBLIC_APP_VARIANT === 'preview'
const getUniqueIdentifier = () => {
    if (IS_DEV) {
        return 'com.mystks.dev'
    }

    if (IS_PREVIEW) {
        return 'com.mystks.preview'
    }

    return 'com.mystks'
}
console.log('ios标识符', getUniqueIdentifier())

const getAppName = () => {
    if (IS_DEV) {
        return 'mystks (Dev)'
    }

    if (IS_PREVIEW) {
        return 'mystks (Preview)'
    }

    return 'mystonks'
}

export default ({ config }) => {
    return {
        ...config,
        name: 'mystks_react_native',
        slug: 'mystksreactnative',
        version: '1.0.1',
        orientation: 'portrait',
        userInterfaceStyle: 'automatic',
        newArchEnabled: true,
        icon: './assets/iconbg.png',
        name: getAppName(),
        installer: 'yarn',
        scheme: 'mystonks',
        ios: {
            ...config.ios,
            splash: {
                image: './assets/splash-ios.jpg',
                resizeMode: 'contain',
                backgroundColor: '#ffffff',
            },
            bundleIdentifier: getUniqueIdentifier(),
            supportsTablet: true,
            googleServicesFile: IS_DEV
                ? './assets/GoogleService-Info-dev.plist'
                : './assets/GoogleService-Info-pre.plist',
            infoPlist: {
                ITSAppUsesNonExemptEncryption: false,
                // 添加以下配置允许 WebView 加载本地内容
                NSAppTransportSecurity: {
                    NSAllowsArbitraryLoads: true,
                    NSAllowsLocalNetworking: true,
                },
                UIFileSharingEnabled: true,
                LSSupportsOpeningDocumentsInPlace: true,
            },
            entitlements: {
                'aps-environment':
                    process.env.EXPO_PUBLIC_APP_VARIANT === 'production'
                        ? 'production'
                        : 'development',
            },
        },
        android: {
            ...config.android,
            splash: {
                image: './assets/splash.png',
                resizeMode: 'cover',
                backgroundColor: '#ffffff',
            },
            package: getUniqueIdentifier(),
            googleServicesFile: IS_DEV
                ? './assets/google-services-dev.json'
                : './assets/google-services-pre.json',
            edgeToEdgeEnabled: true,
            permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
            versionCode: 21,
        },
        web: {
            favicon: './assets/icon.png',
            bundler: 'metro',
        },
        plugins: [
            'expo-background-task',
            'expo-web-browser',
            '@react-native-firebase/app',
            '@react-native-firebase/crashlytics',
            [
                'expo-build-properties',
                {
                    ios: {
                        useFrameworks: 'static',
                    },
                },
            ],
            [
                'expo-image-picker',
                {
                    photosPermission: 'Allow MyStonks to access your photos.',
                    cameraPermission: 'Allow MyStonks to use the camera to take photos.',
                },
            ],
            [
                'expo-dev-client',
                {
                    addGeneratedScheme: false,
                },
            ],
            [
                'expo-local-authentication',
                {
                    faceIDPermission: 'Allow MyStonks to use Face ID.',
                },
            ],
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
            ['./plugins/withTradingView'],
        ],
        extra: {
            eas: {
                projectId: '32fcdd45-03db-4e48-9dfa-999bef44bc55',
            },
        },
        updates: {
            fallbackToCacheTimeout: 0,
            enabled: true,
            url: 'https://u.expo.dev/32fcdd45-03db-4e48-9dfa-999bef44bc55',
        },
        runtimeVersion: '1.0.1',
        owner: 'mystonks',
    }
}
