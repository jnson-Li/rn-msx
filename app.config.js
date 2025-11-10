const IS_DEV = process.env.EXPO_PUBLIC_APP_VARIANT === 'development'
const IS_PREVIEW = process.env.EXPO_PUBLIC_APP_VARIANT === 'preview'

const getUniqueIdentifier = () => {
    if (IS_DEV) {
        return 'com.mystks.mystksdev'
    }

    if (IS_PREVIEW) {
        return 'com.mystks.preview'
    }

    return 'com.mystks.mystonks'
}
console.log('Packaging environment', getUniqueIdentifier())

const getAppName = () => {
    if (IS_DEV) {
        return 'MyStonks (Dev)'
    }

    if (IS_PREVIEW) {
        return 'MyStonks (Preview)'
    }

    return 'MyStonks'
}

const getGoogleServicesFile = () => {
    if (IS_DEV) {
        return './assets/google-services-dev.json'
    }

    if (IS_PREVIEW) {
        return './assets/google-services-pre.json'
    }

    return './assets/google-services-pro.json'
}

const getGoogleInfoPlistFile = () => {
    if (IS_DEV) {
        return './assets/GoogleService-Info-dev.plist'
    }

    if (IS_PREVIEW) {
        return './assets/GoogleService-Info-pre.plist'
    }

    return './assets/GoogleService-Info-pro.plist'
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

            bundleIdentifier: getUniqueIdentifier(),
            supportsTablet: true,
            googleServicesFile: getGoogleInfoPlistFile(),
            infoPlist: {
                ITSAppUsesNonExemptEncryption: false,
            },
            entitlements: {
                'aps-environment':
                    process.env.EXPO_PUBLIC_APP_VARIANT === 'production'
                        ? 'production'
                        : 'development',
            },
            buildNumber: '7',
        },
        android: {
            ...config.android,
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
            package: getUniqueIdentifier(),
            googleServicesFile: getGoogleServicesFile(),
            edgeToEdgeEnabled: true,
            permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
            versionCode: 28,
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
            [
                "react-native-vision-camera",
                {
                    "cameraPermissionText": "MyStonks needs access to your Camera.",

                    // optionally, if you want to record audio:
                    "enableMicrophonePermission": true,
                    "enableCodeScanner": true, // 开启 code scanner
                    "microphonePermissionText": "MyStonks needs access to your Microphone."
                }
            ],
            ['expo-localization'],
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
