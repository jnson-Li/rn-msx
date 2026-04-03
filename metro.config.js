const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')
const { wrapWithReanimatedMetroConfig } = require('react-native-reanimated/metro-config')

const config = {
    // Your existing Metro configuration options
    ...withNativeWind(getDefaultConfig(__dirname), { input: './global.css' }),
}

module.exports = wrapWithReanimatedMetroConfig(config)
