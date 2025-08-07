module.exports = function (api) {
    api.cache(true)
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
                },
            ],
            'react-native-reanimated/plugin',
        ].concat(
            ['preview', 'production'].includes(process.env.EXPO_PUBLIC_APP_VARIANT)
                ? ['transform-remove-console']
                : [],
        ),
    }
}
