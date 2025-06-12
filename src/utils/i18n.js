import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LngDetector from 'i18next-browser-languagedetector'
import en from '@/assets/locales/en.json'
import zh from '@/assets/locales/zh.json'
import zhTW from '@/assets/locales/zh_TW.json'
import ru from '@/assets/locales/ru.json'
import ja from '@/assets/locales/ja.json'
import ko from '@/assets/locales/ko.json'
const userLanguage = navigator.language

const languageGroups = {
    en: 'en',
    'en-US': 'en',
    'en-GB': 'en',
    'en-AU': 'en',
    'en-CA': 'en',
    'en-NZ': 'en',
    'en-IE': 'en',
    'en-ZA': 'en',
    'en-JM': 'en',
    'en-BZ': 'en',
    'en-TT': 'en',
    'en-EG': 'en',

    zh: 'zh',
    'zh-CN': 'zh',
    'zh-SG': 'zh',

    zh_tw: 'zh-TW',
    'zh-TW': 'zh-TW',
    'zh-HK': 'zh-TW',

    ru: 'ru',
    'ru-MI': 'ru',

    ja: 'ja',
    ko: 'ko',
}

// 确保选择的语言是支持的六种语言之一，否则默认使用英语
const getLanguage = (userLang) => {
    const mappedLanguage = languageGroups[userLang]
    // 检查映射后的语言是否是六种支持的语言之一
    if (mappedLanguage && ['en', 'zh', 'zh-TW', 'ru', 'ja', 'ko'].includes(mappedLanguage)) {
        return mappedLanguage
    }
    return 'en' // 默认返回英语
}

i18n.use(LngDetector)
    .use(initReactI18next) // passes i18n down to react-i18next
    .init({
        // resources: combinedResources,
        resources: {
            en: { translation: en },
            zh: { translation: zh },
            zh_TW: { translation: zhTW },
            ru: { translation: ru },
            ja: { translation: ja },
            ko: { translation: ko },
        },
        lng: localStorage.getItem('i18nextLng') || getLanguage(userLanguage), // 设置默认语言为本地存储中的语言或处理后的语言
        // fallbackLng: 'en', // 默认回退语言
        interpolation: {
            escapeValue: false, // React 默认已处理转义
        },
        detection: {
            // 配置自动检测语言的选项
            order: ['localStorage', 'navigator'],
            caches: ['localStorage'],
        },
    })

export default i18n
