import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    getContractPickerCategories,
    getContractPickerPrimaryTabs,
    getContractPickerTags,
} from '../contractPickerV2.config'

/** 管理选择器 UI 状态：Tab / 分类 / 标签 / 搜索 / 排序（不发请求） */
export default function useContractPickerV2Controller({
    initialPrimaryTab = 'favorites',
    initialCategory,
    hideRwaForRegion = false,
}) {
    const { i18n } = useTranslation()
    const language = i18n.resolvedLanguage ?? i18n.language

    // 一级 Tab 列表（来自 config，随语言切换更新文案）
    const primaryTabs = useMemo(() => getContractPickerPrimaryTabs(), [language])
    const safeInitialPrimaryTab = primaryTabs.some((tab) => tab.key === initialPrimaryTab)
        ? initialPrimaryTab
        : primaryTabs[0]?.key ?? 'favorites'

    const [primaryTab, setPrimaryTab] = useState(safeInitialPrimaryTab)
    const [keywordInput, setKeywordInput] = useState('')
    const [debouncedKeyword, setDebouncedKeyword] = useState('')
    // 每个一级 Tab 各自记住二级分类，切换 Tab 不丢失
    const [categoryByPrimaryTab, setCategoryByPrimaryTab] = useState(() => ({
        favorites:
            initialPrimaryTab === 'favorites' && initialCategory
                ? initialCategory
                : getContractPickerCategories('favorites', hideRwaForRegion)[0]?.key ?? 'all',
        spot:
            initialPrimaryTab === 'spot' && initialCategory
                ? initialCategory
                : getContractPickerCategories('spot', hideRwaForRegion)[0]?.key ?? 'rwa',
        futures:
            initialPrimaryTab === 'futures' && initialCategory
                ? initialCategory
                : getContractPickerCategories('futures', hideRwaForRegion)[0]?.key ??
                  'rwa_futures',
    }))
    // 每个二级分类各自记住三级标签，'' 表示「全部」
    const [tagByCategory, setTagByCategory] = useState({
        rwa: '',
        rwa_futures: '',
        crypto: '',
        crypto_futures: '',
    })
    const [sortState, setSortState] = useState({
        field: null,
        order: null,
    })

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedKeyword(keywordInput.trim())
        }, 300)

        return () => clearTimeout(timer)
    }, [keywordInput])

    // 地区合规隐藏 RWA 时，修正已失效的二级分类
    useEffect(() => {
        setCategoryByPrimaryTab((prev) => {
            let changed = false
            const nextState = { ...prev }

            ;['favorites', 'spot', 'futures'].forEach((tabKey) => {
                const categories = getContractPickerCategories(tabKey, hideRwaForRegion)
                const currentValue = prev[tabKey]

                if (!categories.some((item) => item.key === currentValue)) {
                    nextState[tabKey] = categories[0]?.key ?? ''
                    changed = true
                }
            })

            return changed ? nextState : prev
        })
    }, [hideRwaForRegion])

    // 当前 Tab 下可选的二级分类（来自 config，随 Tab 变化）
    const currentCategories = useMemo(
        () => getContractPickerCategories(primaryTab, hideRwaForRegion),
        [hideRwaForRegion, primaryTab, language],
    )
    const activeCategory = categoryByPrimaryTab[primaryTab] ?? currentCategories[0]?.key ?? ''
    const currentTags = useMemo(
        () => getContractPickerTags(activeCategory),
        [activeCategory, language],
    )
    const activeTag = tagByCategory[activeCategory] ?? ''

    return {
        primaryTabs,
        primaryTab,
        setPrimaryTab,
        keywordInput,
        setKeywordInput,
        keyword: debouncedKeyword, // 防抖后的搜索词，供 data hook 本地过滤
        currentCategories,
        activeCategory,
        setActiveCategory: (nextCategory) =>
            setCategoryByPrimaryTab((prev) => ({
                ...prev,
                [primaryTab]: nextCategory,
            })),
        currentTags,
        activeTag,
        setActiveTag: (nextTag) =>
            setTagByCategory((prev) => ({
                ...prev,
                [activeCategory]: nextTag === 'ALL' ? '' : nextTag,
            })),
        sortState,
        // 排序三态：未排序 → desc → asc → 未排序
        toggleSortField: (field) => {
            setSortState((prev) => {
                if (prev.field !== field) {
                    return { field, order: 'desc' }
                }

                if (prev.order === 'desc') {
                    return { field, order: 'asc' }
                }

                return { field: null, order: null }
            })
        },
        resetKeyword: useCallback(() => {
            setKeywordInput('')
            setDebouncedKeyword('')
        }, []),
    }
}
