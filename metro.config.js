const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')
const { wrapWithReanimatedMetroConfig } = require('react-native-reanimated/metro-config')

const config = {
    // Your existing Metro configuration options
    ...withNativeWind(getDefaultConfig(__dirname), { input: './global.css' }),
}

config.resolver = {
    ...config.resolver,
    extraNodeModules: {
        ...(config.resolver?.extraNodeModules ?? {}),
        'react-native-reanimated': path.resolve(__dirname, 'node_modules/react-native-reanimated'),
        'react-native-worklets': path.resolve(__dirname, 'node_modules/react-native-worklets'),
    },
}

module.exports = wrapWithReanimatedMetroConfig(config)
