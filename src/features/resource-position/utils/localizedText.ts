import i18n from 'i18next'

import type { LocalizedField } from '../types'

/**
 * 后端多语言 key 与 App 语言 id 的对照。
 *
 * 两套 key 同时存在：客户端接口下发短码（en / tw / zh / ja / ko / ru / es / pt），
 * 后台管理接口用的是 en-US / zh-CN / zh-TW。每种语言都列出来，命中第一个即返回。
 *
 * 繁体中文必须把 tw 排在 zh 前面：漏掉 tw 会直接回落到简体，
 * 页面照样有内容，但繁中用户看到的是简体文案，属于不报错的错。
 */
const LANGUAGE_KEY_CANDIDATES: Record<string, string[]> = {
    en: ['en_us', 'en', 'en_gb'],
    zh: ['zh_cn', 'zh', 'zh_hans'],
    zh_tw: ['zh_tw', 'tw', 'zh_hk', 'hk', 'zh_hant', 'zh_cn', 'zh'],
    ja: ['ja_jp', 'ja'],
    ko: ['ko_kr', 'ko'],
    ru: ['ru_ru', 'ru'],
}

/** 统一成小写下划线形式：zh-TW / zh_TW / zhTW → zh_tw */
const normalizeLanguageKey = (value: string) =>
    value
        .trim()
        .replace(/([a-z])([A-Z])/g, '$1_$2')
        .replace(/-/g, '_')
        .toLowerCase()

const buildCandidates = (languageId?: string | null) => {
    const normalized = normalizeLanguageKey(languageId || '')
    if (!normalized) return LANGUAGE_KEY_CANDIDATES.en

    const exact = LANGUAGE_KEY_CANDIDATES[normalized]
    if (exact) return exact

    // zh_hans_cn 这类扩展写法退到主语言
    const primary = normalized.split('_')[0]
    return LANGUAGE_KEY_CANDIDATES[primary] || [normalized, primary]
}

const isNonEmptyString = (value: unknown): value is string =>
    typeof value === 'string' && value.trim().length > 0

/**
 * 从后端多语言对象里取当前语言文案。
 *
 * 取值顺序：当前语言的候选 key → 英文 → 对象里第一个非空值。
 * 传入字符串时原样返回，便于后端把单语言字段直接下发成字符串。
 */
export const resolveLocalizedText = (field: LocalizedField, languageId?: string | null): string => {
    if (isNonEmptyString(field)) return field.trim()
    if (!field || typeof field !== 'object') return ''

    const normalizedEntries = new Map<string, string>()
    Object.keys(field).forEach((key) => {
        const value = (field as Record<string, string>)[key]
        if (!isNonEmptyString(value)) return
        normalizedEntries.set(normalizeLanguageKey(key), value.trim())
    })

    if (normalizedEntries.size === 0) return ''

    const candidates = [
        ...buildCandidates(languageId ?? i18n.language),
        ...LANGUAGE_KEY_CANDIDATES.en,
    ]

    for (const candidate of candidates) {
        const hit = normalizedEntries.get(candidate)
        if (hit) return hit
    }

    // 语言完全对不上时，宁可展示别的语言也不要留空白弹窗
    const [firstValue] = normalizedEntries.values()
    return firstValue || ''
}

/**
 * 组件外读取当前语言 id（i18n.language 可能是 zh-TW，也可能是 zh_TW）。
 */
export const getCurrentLanguageId = () => i18n.language || 'en'
