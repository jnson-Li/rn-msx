import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, View, FlatList } from 'react-native'
import AppText from '@/components/AppText'
// import { BottomSheetFlatList } from '@gorhom/bottom-sheet'
import useDebounce from '@/hooks/useDebounce.js'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { getRwaData } from '@/api/us-trade.js'
import { favoriteAdd, favoriteDelete, getStockContractDetailBySymbol } from '@/api/contract.js'
import {
    setContractListStore,
    setContractSelected,
    setCurrentContract,
} from '@/store/slices/contractslices.js'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import { canClick, truncateDecimalTrimZero } from '@/utils/utils.js'
import HeaderComponents from './ContractDialogHeaderComponents'
import ContractDialogContractListItem from './ContractDialogContractListItem'
import { scale, verticalScale } from '@/utils/size-matters'
import navigation from '@/navigation/navigation'
import { CONTRACT_DIALOG_DARK_THEME } from './contractDialogDarkTheme'

const CHINESE_NAME_MAX_WIDTH = 7

const getCharacterDisplayWidth = (character) => {
    const codePoint = character.codePointAt(0) ?? 0

    if (
        (codePoint >= 0x1100 && codePoint <= 0x11ff) ||
        (codePoint >= 0x2e80 && codePoint <= 0xa4cf) ||
        (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
        (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
        (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
        (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
        (codePoint >= 0xff00 && codePoint <= 0xff60) ||
        (codePoint >= 0xffe0 && codePoint <= 0xffe6)
    ) {
        return 1
    }

    return 0.5
}

const truncateByChineseCharacterWidth = (value, maxWidth = CHINESE_NAME_MAX_WIDTH) => {
    if (!value) return value

    let width = 0
    let result = ''

    for (const character of Array.from(value)) {
        const nextWidth = width + getCharacterDisplayWidth(character)

        if (nextWidth > maxWidth) {
            return `${result}...`
        }

        width = nextWidth
        result += character
    }

    return value
}

function EmptyText({ text }) {
    return (
        <View style={styles.emptyWrap}>
            <NoDataIcon size={108} fill={''} />
            <AppText
                className="text-[--color-text-subtle] text-center"
                style={styles.emptyText}
                fontFamily="regular"
            >
                {text}
            </AppText>
        </View>
    )
}

// --- REGION-RWA-FILTER: RWA 看板(Tab 使用 getRwaData)---
const RwaMarketBoardListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        sortParams,
        activeIndex,
        onSortChange,
        onCloseDialog,
        onSelect,
        theme,
        forceDark = false,
        preferSelectionCallback = false,
        hideRwaForRegion = false,
    }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false)

        const dispatch = useDispatch()
        const { t, i18n } = useTranslation()
        const language = i18n.resolvedLanguage ?? i18n.language
        const toast = useToast()
        const { requireLogin } = useRequireLogin()

        // 防重复点击：2s 内不允许再次触发收藏/取消收藏
        const canClickGuard = useRef(canClick()).current

        const normalizeNumber = (v, fallback = 0) => {
            const n = Number(v)
            return Number.isFinite(n) ? n : fallback
        }

        const fetchData = async ({
            searchText = '',
            rank = '',
            sortedBy = '',
            isPolling = false,
        } = {}) => {
            if (hideRwaForRegion) {
                if (!isPolling) {
                    setContractList([])
                    setIsInitialized(true)
                    setIsLoading(false)
                }
                return
            }

            if (!isPolling) setIsLoading(true)
            if (isPolling && (!isInitialized || isLoading)) return
            if (!isPolling && isLoading) return

            try {
                const rwaRes = await getRwaData({})
                const rawList = Array.isArray(rwaRes?.data?.list) ? rwaRes.data.list : []

                // store raw list（用于“调保证金”通过 symbol 反查）
                dispatch(setContractListStore(rawList))

                const kw = searchText.trim().toLowerCase()
                const filtered = kw
                    ? rawList.filter((item) => {
                          const symbol = String(item?.symbol ?? '').toLowerCase()
                          const name = String(item?.name ?? '').toLowerCase()
                          const nameZh = String(item?.nameZh ?? '').toLowerCase()
                          return symbol.includes(kw) || name.includes(kw) || nameZh.includes(kw)
                      })
                    : rawList

                let displayList = filtered.map((item) => {
                    const baseSymbol = String(item?.symbol ?? '')
                    const displaySymbol = baseSymbol.includes('.M')
                        ? baseSymbol
                        : baseSymbol
                          ? `${baseSymbol}.M`
                          : baseSymbol

                    const scope =
                        item?.upDownsScope ??
                        item?.todaysChangePerc ??
                        item?.change_prec ??
                        item?.changePct ??
                        0

                    const price = item?.price ?? item?.lastPrice ?? item?.priceText ?? 0
                    const pricePrecision = item?.pricePrecision ?? item?.price_prec ?? 2

                    return {
                        ...item,
                        id: item?.id ?? baseSymbol,
                        symbol: displaySymbol,
                        upDownsScope: normalizeNumber(scope, 0),
                        price: normalizeNumber(price, 0),
                        pricePrecision: normalizeNumber(pricePrecision, 2),
                        isFavorite: item?.isFavorite ?? item?.isFavorite ?? 0,
                    }
                })

                if (sortedBy === 'upDownsScope') {
                    const order = rank === 'asc' ? 1 : -1
                    displayList = [...displayList].sort((a, b) => {
                        return (a.upDownsScope - b.upDownsScope) * order
                    })
                }

                if (!isPolling) {
                    setContractList(displayList)
                } else {
                    setContractList((prevList) => {
                        if (!Array.isArray(prevList) || prevList.length === 0) return displayList

                        const updateMap = new Map()
                        displayList.forEach((item) => {
                            updateMap.set(String(item.id ?? item.symbol), {
                                price: item.price,
                                upDownsScope: item.upDownsScope,
                                pricePrecision: item.pricePrecision,
                            })
                        })

                        // 轮询时只更新行情字段，避免覆盖本地收藏状态导致闪烁
                        return prevList.map((item) => {
                            const update = updateMap.get(String(item.id ?? item.symbol))
                            if (update) {
                                return {
                                    ...item,
                                    price: update.price,
                                    upDownsScope: update.upDownsScope,
                                    pricePrecision: update.pricePrecision,
                                }
                            }
                            return item
                        })
                    })
                }
            } catch (e) {
                console.warn('获取 RWA 看板数据失败:', e)
            } finally {
                setIsInitialized(true)
                setIsLoading(false)
            }
        }

        const debouncedFetchData = useDebounce(fetchData, 300)

        useEffect(() => {
            setIsInitialized(false)
            if (searchText) {
                debouncedFetchData({ searchText, ...sortParams })
            } else {
                fetchData({ ...sortParams })
            }
        }, [searchText, sortParams])

        useEffect(() => {
            let intervalId = null
            if (isPollingEnabled && isInitialized) {
                intervalId = setInterval(() => {
                    if (searchText) {
                        debouncedFetchData({ searchText, ...sortParams, isPolling: true })
                    } else {
                        fetchData({ ...sortParams, isPolling: true })
                    }
                }, 2000)
            }

            return () => {
                if (intervalId) clearInterval(intervalId)
            }
        }, [searchText, sortParams, isPollingEnabled, isInitialized])

        const handleAddFavoriteOrCancel = (item) => {
            return requireLogin(
                () => {
                    // 防止短时间重复点击导致重复请求/重复乐观更新
                    if (!canClickGuard()) return null

                    const itemId = item.id
                    const symbol = String(item.symbol ?? '').replace('.M', '')

                    const newFavoriteStatus = !item.isFavorite
                    setContractList((prevList) =>
                        (prevList ?? []).map((contract) =>
                            contract.id === itemId
                                ? { ...contract, isFavorite: newFavoriteStatus }
                                : contract,
                        ),
                    )

                    if (item.isFavorite) {
                        favoriteDelete({ symbol, type: 1 })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_remove_favorite'),
                                    type: 'success',
                                    // duration: 2000,
                                    // position: 'top',
                                    // offset: -80,
                                })
                            })
                            .catch((err) => {
                                setContractList((prevList) =>
                                    (prevList ?? []).map((contract) =>
                                        contract.id === itemId
                                            ? { ...contract, isFavorite: item.isFavorite }
                                            : contract,
                                    ),
                                )
                                toast.show({
                                    message: err?.message || t('commonall_error_toast'),
                                    type: 'error',
                                })
                                console.warn('RWA 看板取消收藏失败:', err)
                            })
                    } else {
                        favoriteAdd({ symbol, type: 1 })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_add_favorite'),
                                    type: 'success',
                                    // duration: 2000,
                                    // position: 'top',
                                    // offset: -80,
                                })
                            })
                            .catch((err) => {
                                setContractList((prevList) =>
                                    (prevList ?? []).map((contract) =>
                                        contract.id === itemId
                                            ? { ...contract, isFavorite: item.isFavorite }
                                            : contract,
                                    ),
                                )
                                toast.show({
                                    message: err?.message || t('commonall_error_toast'),
                                    type: 'error',
                                })
                                console.warn('RWA 看板添加收藏失败:', err)
                            })
                    }
                },
                { stack: 'ContractPage' },
                () => {
                    onCloseDialog?.()
                    return new Promise((resolve) => setTimeout(resolve, 350))
                },
            )
        }

        const handleSelectContract = useCallback(
            async (symbol) => {
                const selected = String(symbol ?? '')
                if (preferSelectionCallback && onSelect) {
                    onSelect(selected, { sourceTabKey: 'contract_tab_rwa_market_board' })
                    onCloseDialog?.()
                    return
                }
                // dispatch(setContractSelected(selected))
                // try {
                //     const res = await getStockContractDetailBySymbol(selected)
                //     dispatch(setCurrentContract({ ...res.data }))
                // } catch (error) {
                //     console.warn('获取合约详情失败:', error)
                // } finally {
                //     onCloseDialog?.()
                // }
                onCloseDialog?.()
                navigation.navigate('Stonks100ChartDetailsV2', {
                    symbol: selected,
                })
            },
            [onCloseDialog, onSelect, preferSelectionCallback],
        )

        return (
            <View className="flex-1" style={forceDark ? CONTRACT_DIALOG_DARK_THEME : undefined}>
                <HeaderComponents onSortChange={onSortChange} activeIndex={activeIndex} />
                <View style={{ height: '88%' }}>
                    <FlatList
                        data={contractList}
                        showsVerticalScrollIndicator={false}
                        keyExtractor={(item) => String(item.id ?? item.symbol)}
                        contentContainerStyle={styles.listContent}
                        renderItem={({ item }) => (
                            <ContractDialogContractListItem
                                item={item}
                                forceDark={forceDark}
                                onPressItem={(selectedItem) =>
                                    handleSelectContract(
                                        String(selectedItem.symbol ?? '').replace('.M', ''),
                                    )
                                }
                                // 保持当前行为一致：RWA 列表暂不启用收藏点击
                                onPressFavorite={handleAddFavoriteOrCancel}
                                itemContainerClassName="py-2.5 flex-1 flex-row items-center justify-between"
                            >
                                {item.nameZh && language === 'zh' ? (
                                    <View className="flex flex-col justify-start gap-1">
                                        <View className="flex flex-row items-baseline">
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[14px] font-[600] text-[--color-text]"
                                            >
                                                {truncateByChineseCharacterWidth(item.nameZh)}
                                            </AppText>
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[12px] font-[500] ml-1 text-[--color-text-subtle]"
                                            >
                                                / USDT
                                            </AppText>
                                        </View>
                                        <View className="flex flex-row items-start justify-start">
                                            <AppText
                                                fontFamily="medium"
                                                className="text-[12px] font-[500] text-[--color-text-subtle]"
                                                useFontForAllLanguages
                                            >
                                                {item.symbol}
                                            </AppText>
                                        </View>
                                    </View>
                                ) : (
                                    <View className="flex flex-row items-center">
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[14px] font-[600] text-[--color-text]"
                                            useFontForAllLanguages
                                        >
                                            {item.symbol}
                                        </AppText>
                                        <AppText
                                            fontFamily="medium"
                                            className="text-[12px] font-[500] text-[--color-text-subtle]"
                                        >
                                            {' '}
                                            / USDT
                                        </AppText>
                                    </View>
                                )}
                                <View className="flex flex-col items-end">
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[14px] font-[600] text-[--color-text]"
                                        useFontForAllLanguages
                                    >
                                        {'$' +
                                            truncateDecimalTrimZero(
                                                item.price,
                                                item.pricePrecision,
                                            )}
                                    </AppText>
                                    <AppText
                                        fontFamily="medium"
                                        useFontForAllLanguages
                                        className={
                                            item.upDownsScope > 0
                                                ? 'text-[--color-text-up] text-[14px] font-[400]'
                                                : 'text-[--color-text-down] text-[14px] font-[400]'
                                        }
                                    >
                                        {truncateDecimalTrimZero(item.upDownsScope, 2) + '%'}
                                    </AppText>
                                </View>
                            </ContractDialogContractListItem>
                        )}
                        ListEmptyComponent={
                            <View className="items-center justify-center flex-1 py-10">
                                {isLoading || contractList == null ? (
                                    <ActivityIndicator size="small" color="#999" />
                                ) : (
                                    <EmptyText text={t('colisting_list_text_nodata')} />
                                )}
                            </View>
                        }
                    />
                </View>
            </View>
        )
    },
)

const styles = {
    listContent: {
        paddingBottom: verticalScale(10),
    },
    emptyWrap: {
        paddingVertical: scale(45),
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyText: {
        fontSize: scale(13),
        marginTop: scale(20),
    },
}

export default RwaMarketBoardListComponents
