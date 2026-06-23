import i18n from '@/utils/i18n'

export const getCurrentLang = () => i18n.resolvedLanguage ?? i18n.language ?? 'en'

export const resolveLocalizedContent = (localizedEntries, lang = getCurrentLang()) => {
    if (!Array.isArray(localizedEntries) || localizedEntries.length === 0) return null

    const matched = localizedEntries.find((entry) => entry?.langKey === lang)
    if (matched?.content) return matched.content

    const enMatched = localizedEntries.find((entry) => entry?.langKey === 'en')
    if (enMatched?.content) return enMatched.content

    const firstWithContent = localizedEntries.find((entry) => entry?.content)
    return firstWithContent?.content ?? null
}
