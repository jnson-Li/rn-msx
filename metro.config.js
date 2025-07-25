const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')
const { wrapWithReanimatedMetroConfig } = require('react-native-reanimated/metro-config')

// 获取默认配置
const defaultConfig = getDefaultConfig(__dirname)

// 添加 Node.js 核心模块的 polyfill 配置
defaultConfig.resolver.extraNodeModules = {
    ...defaultConfig.resolver.extraNodeModules, // 保留现有配置
    buffer: require.resolve('buffer'),
    crypto: require.resolve('crypto-browserify'),
    stream: require.resolve('stream-browserify'),
    process: require.resolve('process/browser'),
}

// 应用 nativewind 和 reanimated 配置
const config = withNativeWind(defaultConfig, {
    input: './global.css',
})

module.exports = wrapWithReanimatedMetroConfig(config)
