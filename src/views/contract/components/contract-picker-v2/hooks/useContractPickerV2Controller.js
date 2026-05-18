import { useEffect, useMemo, useState } from 'react'
import useDebounce from '@/hooks/useDebounce.js'
import {
    getContractPickerCategories,
    getContractPickerPrimaryTabs,
    getContractPickerTags,
} from '../contractPickerV2.config'

export default function useContractPickerV2Controller({
    initialPrimaryTab = 'favorites',
    initialCategory,
    hideRwaForRegion = false,
}) {
    const primaryTabs = useMemo(() => getContractPickerPrimaryTabs(), [])
    const safeInitialPrimaryTab = primaryTabs.some((tab) => tab.key === initialPrimaryTab)
        ? initialPrimaryTab
        : primaryTabs[0]?.key ?? 'favorites'

    const [primaryTab, setPrimaryTab] = useState(safeInitialPrimaryTab)
    const [keywordInput, setKeywordInput] = useState('')
    const [debouncedKeyword, setDebouncedKeyword] = useState('')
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

    const updateDebouncedKeyword = useDebounce((nextValue) => {
        setDebouncedKeyword(nextValue.trim())
    }, 300)

    useEffect(() => {
        updateDebouncedKeyword(keywordInput)
    }, [keywordInput, updateDebouncedKeyword])

    useEffect(() => {
        setCategoryByPrimaryTab((prev) => {
            const nextState = { ...prev }
            ;['favorites', 'spot', 'futures'].forEach((tabKey) => {
                const categories = getContractPickerCategories(tabKey, hideRwaForRegion)
                const currentValue = prev[tabKey]

                if (!categories.some((item) => item.key === currentValue)) {
                    nextState[tabKey] = categories[0]?.key ?? ''
                }
            })

            return nextState
        })
    }, [hideRwaForRegion])

    const currentCategories = useMemo(
        () => getContractPickerCategories(primaryTab, hideRwaForRegion),
        [hideRwaForRegion, primaryTab],
    )
    const activeCategory = categoryByPrimaryTab[primaryTab] ?? currentCategories[0]?.key ?? ''
    const currentTags = useMemo(() => getContractPickerTags(activeCategory), [activeCategory])
    const activeTag = tagByCategory[activeCategory] ?? ''

    return {
        primaryTabs,
        primaryTab,
        setPrimaryTab,
        keywordInput,
        setKeywordInput,
        keyword: debouncedKeyword,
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
        resetKeyword: () => {
            setKeywordInput('')
            setDebouncedKeyword('')
        },
    }
}

