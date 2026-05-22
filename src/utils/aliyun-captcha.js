import Constants from 'expo-constants'

const DEFAULT_PREFIX = '1rc5jje'
const TEST_SCENE_ID = 'aorlbwu10'
const PROD_SCENE_ID = 'jx6dj16ih'

export const getAliyunCaptchaConfig = () => {
    const extra = Constants.expoConfig?.extra || {}
    const appVariant =
        process.env.EXPO_PUBLIC_APP_VARIANT ||
        extra.EXPO_PUBLIC_APP_VARIANT ||
        extra.APP_VARIANT ||
        ''

    return {
        prefix: (
            process.env.EXPO_PUBLIC_ALIYUN_CAPTCHA_PREFIX ||
            extra.EXPO_PUBLIC_ALIYUN_CAPTCHA_PREFIX ||
            DEFAULT_PREFIX
        ).trim(),
        sceneId: (
            process.env.EXPO_PUBLIC_ALIYUN_CAPTCHA_SCENE_ID ||
            extra.EXPO_PUBLIC_ALIYUN_CAPTCHA_SCENE_ID ||
            (appVariant === 'production' ? PROD_SCENE_ID : TEST_SCENE_ID)
        ).trim(),
        region: (
            process.env.EXPO_PUBLIC_ALIYUN_CAPTCHA_REGION ||
            extra.EXPO_PUBLIC_ALIYUN_CAPTCHA_REGION ||
            'sgp'
        ).trim(),
    }
}

export const normalizeAliyunCaptchaLang = (lang = '') => {
    const lowerLang = lang.toLowerCase()

    if (lowerLang.startsWith('zh')) return lowerLang.includes('tw') ? 'tw' : 'cn'
    if (lowerLang.startsWith('ja')) return 'ja'
    if (lowerLang.startsWith('ko')) return 'ko'
    if (lowerLang.startsWith('ru')) return 'ru'
    if (lowerLang.startsWith('pt')) return 'pt'
    if (lowerLang.startsWith('es')) return 'es'
    if (lowerLang.startsWith('fr')) return 'fr'
    if (lowerLang.startsWith('de')) return 'de'

    return 'en'
}

export const buildAliyunCaptchaParams = (verifyResult) => {
    if (!verifyResult?.captchaVerifyParam) return ''

    return verifyResult.captchaVerifyParam
}
