const IS_DEV = process.env.EXPO_PUBLIC_APP_VARIANT === 'development'
const IS_PREVIEW = process.env.EXPO_PUBLIC_APP_VARIANT === 'preview'
const withCustomPrebuild = require('./prebuild-config.js')
const getUniqueIdentifier = () => {
    if (IS_DEV) {
        return 'com.mystks.dev'
    }

    if (IS_PREVIEW) {
        return 'com.mystks.preview'
    }

    return 'com.mystks'
}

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
    const finalConfig = {
        ...config,
        name: 'mystks_react_native',
        slug: 'mystksreactnative',
        version: '1.0.0',
        orientation: 'portrait',
        userInterfaceStyle: 'automatic',
        newArchEnabled: true,
        icon: './assets/iconbg.png',
        name: getAppName(),
        scheme: 'com.mystks.dev',
        installer: 'yarn',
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
            permissions: ['INTERNET', 'CAMERA', 'ACCESS_FINE_LOCATION'],
            versionCode: 1,
        },
        web: {
            favicon: './assets/icon.png',
            bundler: 'metro',
        },
        plugins: [
            'expo-background-task',
            'expo-web-browser',
            [
                'expo-image-picker',
                {
                    photosPermission: 'Allow mtstonks to access your photos.',
                    cameraPermission: '允许访问相机以拍摄照片',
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
                    faceIDPermission: 'Allow mystonks to use Face ID.',
                },
            ],
            [
                'expo-media-library',
                {
                    photosPermission: 'Allow mtstonks to access your photos.',
                    savePhotosPermission: 'Allow mtstonks to save photos.',
                    isAccessMediaLocationEnabled: true,
                },
            ],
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
        runtimeVersion: '1.0.0',
        owner: 'mystonks',
    }
    return withCustomPrebuild(finalConfig)
}
