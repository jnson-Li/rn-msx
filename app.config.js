const IS_DEV = process.env.APP_VARIANT === 'development'
const IS_PREVIEW = process.env.APP_VARIANT === 'preview'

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

    return 'mystks: Emoji Stickers'
}

export default ({ config }) => {
    console.log('IS_PREVIEW', IS_PREVIEW)

    return {
        ...config,
        icon: './assets/icon.png',
        name: getAppName(),
        ios: {
            ...config.ios,
            bundleIdentifier: getUniqueIdentifier(),
        },
        android: {
            ...config.android,
            package: getUniqueIdentifier(),
            adaptiveIcon: {
                foregroundImage: './assets/icon.png',
                backgroundColor: '#ffffff',
            },
        },
        plugins: [
            'expo-web-browser',
            [
                'expo-dev-client',
                {
                    addGeneratedScheme: !!IS_DEV,
                },
            ],
        ],
    }
}
