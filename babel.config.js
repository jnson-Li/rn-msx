module.exports = function (api) {
    api.cache(true)
    return {
        presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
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
        ],
    }
}
