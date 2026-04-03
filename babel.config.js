module.exports = function (api) {
    api.cache(true)
    const isDevelopment = process.env.EXPO_PUBLIC_APP_VARIANT == 'development'

    return {
        presets: [
            [
                'babel-preset-expo',
                { jsxImportSource: 'nativewind', unstable_transformImportMeta: true },
            ],
            'nativewind/babel',
        ],
        plugins: [
            [
                'module-resolver',
                {
                    alias: {
                        '@': './src', // 你希望用 @ 指向 src 目录
                    },
                    extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
                },
            ],
            ...(!isDevelopment ? ['transform-remove-console'] : []),
            'react-native-reanimated/plugin',
        ],
    }
}
