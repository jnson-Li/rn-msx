import Constants from 'expo-constants'

const ENV = {
    nodeEnv: Constants.expoConfig?.extra?.nodeEnv || process.env.NODE_ENV || 'development',
    version: process.env.DCS_VERSION || '1.0.0',
    buildNumber: process.env.DCS_BUILD_NUMBER,
    baseUrl:
        Constants.expoConfig?.extra?.baseUrl ||
        process.env.DCS_BASE_URL ||
        'https://test.test9527.xyz',
}
console.log('envenv', {
    extra: Constants.expoConfig?.extra,
    nodeEnv: process.env.NODE_ENV,
    version: process.env.DCS_VERSION,
    buildNumber: process.env.DCS_BUILD_NUMBER,
    platform: process.env.DCS_PLATFORM,
    baseUrl:
        Constants.expoConfig?.extra?.dcsccUrl ||
        process.env.DCSCC_URL ||
        'https://test.test9527.xyz',
})

export { ENV }
