import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, View } from 'react-native'
import AppText from '@/components/AppText'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import {
    favoriteDelete,
    getStockContractDetailBySymbol,
    getStockContractProducts,
} from '@/api/contract.js'
import { getRwaData } from '@/api/us-trade.js'
import { setContractSelected, setCurrentContract } from '@/store/slices/contractslices.js'
import NoDataIcon from '@/assets/icon/NoDataIcon'
import HeaderComponents from './ContractDialogHeaderComponents'
import ContractDialogContractListItem from './ContractDialogContractListItem'
import { truncateDecimalTrimZero } from '@/utils/utils.js'
import { scale, verticalScale } from '@/utils/size-matters'
import navigation from '@/navigation/navigation'
import { proportStyles } from '@/styles/proportStyles'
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

const FavoritesListComponents = React.memo(
    ({
        searchText,
        isPollingEnabled,
        coType,
        activeIndex,
        onSortChange,
        onCloseDialog,
        theme,
        forceDark = false,
        onSelect,
        preferSelectionCallback = false,
        hideRwaForRegion = false,
    }) => {
        const [contractList, setContractList] = useState(null)
        const [isLoading, setIsLoading] = useState(false)
        const [isInitialized, setIsInitialized] = useState(false)
        const { t, i18n } = useTranslation()
        const language = i18n.resolvedLanguage ?? i18n.language
        const dispatch = useDispatch()
        const currentContract = useSelector((state) => state.contract.currentContract)
        const toast = useToast()
        const { requireLogin } = useRequireLogin()
        const requestIdRef = useRef(0)
        const isMountedRef = useRef(true)
        const isLoadingRef = useRef(false)
        const isInitializedRef = useRef(false)

        const updateLoadingState = useCallback((nextValue) => {
            isLoadingRef.current = nextValue
            setIsLoading(nextValue)
        }, [])

        const updateInitializedState = useCallback((nextValue) => {
            isInitializedRef.current = nextValue
            setIsInitialized(nextValue)
        }, [])

        useEffect(() => {
            return () => {
                isMountedRef.current = false
                requestIdRef.current += 1
            }
        }, [])

        const normalizeNumber = (v, fallback = 0) => {
            const n = Number(v)
            return Number.isFinite(n) ? n : fallback
        }

        const mapRwaFavoriteRows = useCallback((rawList) => {
            const favoriteRows = rawList.filter((item) => {
                const favoriteValue = item?.isFavorite ?? item?.is_favorite
                return favoriteValue === true || favoriteValue === 1
            })

            return favoriteRows.map((item) => {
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
                }
            })
        }, [])

        const fetchData = useCallback(
            async ({
                searchText: nextSearchText = '',
                coType: nextCoType = 1,
                isPolling = false,
                requestId,
            } = {}) => {
                if (nextCoType === 2 && hideRwaForRegion) {
                    if (!isPolling && requestId === requestIdRef.current && isMountedRef.current) {
                        setContractList([])
                        updateInitializedState(true)
                        updateLoadingState(false)
                    }
                    return
                }

                if (isPolling && (!isInitializedRef.current || isLoadingRef.current)) return
                if (!isPolling && requestId !== requestIdRef.current) return

                if (!isPolling) {
                    updateLoadingState(true)
                }

                try {
                    if (nextCoType === 2) {
                        const rwaRes = await getRwaData({})
                        const rawList = Array.isArray(rwaRes?.data?.list) ? rwaRes.data.list : []
                        let list = mapRwaFavoriteRows(rawList)
                        const keyword = String(nextSearchText ?? '')
                            .trim()
                            .toLowerCase()

                        if (keyword) {
                            list = list.filter((item) => {
                                const symbol = String(item?.symbol ?? '').toLowerCase()
                                const name = String(item?.name ?? '').toLowerCase()
                                const nameZh = String(item?.nameZh ?? '').toLowerCase()
                                return (
                                    symbol.includes(keyword) ||
                                    name.includes(keyword) ||
                                    nameZh.includes(keyword)
                                )
                            })
                        }

                        if (!isMountedRef.current || requestId !== requestIdRef.current) return

                        if (!isPolling) {
                            setContractList(list)
                        } else {
                            setContractList((prevList) => {
                                const updateMap = new Map()
                                list.forEach((item) => {
                                    updateMap.set(item.id, {
                                        price: item.price,
                                        upDownsScope: item.upDownsScope,
                                    })
                                })

                                return (prevList ?? []).map((item) => {
                                    const updateItem = updateMap.get(item.id)
                                    return updateItem ? { ...item, ...updateItem } : item
                                })
                            })
                        }
                    } else {
                        let params = {
                            pageIndex: 1,
                            pageSize: 200,
                            favorite: 1,
                            coType: nextCoType,
                        }

                        if (nextSearchText) params.search = nextSearchText

                        const res = await getStockContractProducts(params)
                        const list = Array.isArray(res?.data?.list) ? res.data.list : []
                        const nextList =
                            nextCoType === 1
                                ? list.map((item) => ({
                                      ...item,
                                      symbol: item.symbol + 'USDT',
                                  }))
                                : list

                        if (!isMountedRef.current || requestId !== requestIdRef.current) return

                        if (!isPolling) {
                            setContractList(nextList)
                        } else {
                            setContractList((prevList) => {
                                const safePrevList = Array.isArray(prevList) ? prevList : []
                                const updateMap = new Map()
                                nextList.forEach((item) => {
                                    updateMap.set(item.id, {
                                        price: item.price,
                                        upDownsScope: item.upDownsScope,
                                    })
                                })

                                return safePrevList.map((item) => {
                                    const updateItem = updateMap.get(item.id)
                                    return updateItem ? { ...item, ...updateItem } : item
                                })
                            })
                        }
                    }
                } catch (e) {
                    console.warn('获取收藏数据失败:', e)
                } finally {
                    if (!isMountedRef.current || requestId !== requestIdRef.current) return
                    updateInitializedState(true)
                    updateLoadingState(false)
                }
            },
            [hideRwaForRegion, mapRwaFavoriteRows, updateInitializedState, updateLoadingState],
        )

        useEffect(() => {
            const nextRequestId = requestIdRef.current + 1
            requestIdRef.current = nextRequestId
            setContractList(null)
            updateInitializedState(false)
            fetchData({
                searchText,
                coType,
                requestId: nextRequestId,
            })
        }, [searchText, coType, hideRwaForRegion, fetchData, updateInitializedState])

        useEffect(() => {
            let intervalId = null

            if (isPollingEnabled && isInitialized) {
                intervalId = setInterval(() => {
                    fetchData({
                        searchText,
                        coType,
                        isPolling: true,
                        requestId: requestIdRef.current,
                    })
                }, 2000)
            }

            return () => {
                if (intervalId) {
                    clearInterval(intervalId)
                }
            }
        }, [isPollingEnabled, isInitialized, searchText, coType, hideRwaForRegion, fetchData])

        const handleCanlcelFavorite = useCallback(
            (item) => {
                return requireLogin(
                    () => {
                        const itemId = item.id
                        const symbol =
                            coType === 1
                                ? item.symbol.replace('USDT', '')
                                : coType === 2
                                  ? item.symbol.replace('.M', '')
                                  : item.symbol

                        favoriteDelete({
                            symbol,
                            type: coType === 2 ? 1 : coType === 3 ? 3 : 2,
                        })
                            .then(() => {
                                toast.show({
                                    message: t('stonks_remove_favorite'),
                                })
                                setContractList((prevList) =>
                                    (prevList ?? []).filter((contract) => contract.id !== itemId),
                                )

                                if (currentContract?.symbol && symbol === currentContract.symbol) {
                                    dispatch(
                                        setCurrentContract((prev) => ({
                                            ...prev,
                                            is_favorite: 0,
                                        })),
                                    )
                                }
                            })
                            .catch((err) => {
                                console.warn('取消收藏失败:', err)
                            })
                    },
                    { stack: 'ContractPage' },
                    () => {
                        onCloseDialog?.()
                        return new Promise((resolve) => setTimeout(resolve, 350))
                    },
                )
            },
            [coType, currentContract, dispatch, onCloseDialog, requireLogin, t, toast],
        )

        const handleSelectContract = useCallback(
            async (symbol) => {
                const filterSymbol =
                    coType === 1
                        ? String(symbol).replace('USDT', '')
                        : coType === 2
                          ? String(symbol).replace('.M', '')
                          : symbol

                if (coType === 2) {
                    if (preferSelectionCallback && onSelect) {
                        onSelect(filterSymbol, { coType })
                        onCloseDialog?.()
                        return
                    }

                    onCloseDialog?.()
                    navigation.navigate('Stonks100ChartDetailsV2', {
                        symbol: String(symbol).replace('.M', ''),
                    })
                    return
                }

                if (onSelect) {
                    onSelect(filterSymbol, { coType })
                    onCloseDialog?.()
                } else {
                    dispatch(setContractSelected(filterSymbol))
                    const _fetchedAt = Date.now()

                    try {
                        const res = await getStockContractDetailBySymbol(filterSymbol)
                        dispatch(setCurrentContract({ ...res.data, _fetchedAt }))
                    } catch (error) {
                        console.warn('获取合约详情失败:', error)
                    } finally {
                        onCloseDialog?.()
                    }
                }
            },
            [coType, dispatch, onCloseDialog, onSelect, preferSelectionCallback],
        )

        const renderPageHeader = useCallback(
            (item) => {
                if (coType === 1) {
                    return (
                        <View className="flex-1 flex-row items-center justify-between">
                            <View className="flex-row items-center gap-2">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[14px] font-[600] text-[--color-text]"
                                >
                                    {item.symbol}
                                </AppText>
                                <View
                                    style={[
                                        proportStyles.pv2,
                                        proportStyles.ph6,
                                        proportStyles.br4,
                                    ]}
                                    className="bg-[--color-bg-perpetual-t16]"
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text-perpetual] text-center font-[400]"
                                        style={proportStyles.fs12}
                                    >
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </AppText>
                                </View>
                            </View>
                            <View className="flex flex-col items-end">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[14px] font-[600] text-[--color-text]"
                                    useFontForAllLanguages
                                >
                                    {'$' + truncateDecimalTrimZero(item.price, 2)}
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
                                    {item.upDownsScope + '%'}
                                </AppText>
                            </View>
                        </View>
                    )
                }

                if (coType === 3) {
                    return (
                        <View className="flex-1 flex-row items-center justify-between">
                            <View className="flex-row items-center gap-2">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[14px] font-[600] text-[--color-text]"
                                    useFontForAllLanguages
                                >
                                    {item.symbol}
                                </AppText>
                                <View
                                    style={[
                                        proportStyles.pv2,
                                        proportStyles.ph6,
                                        proportStyles.br4,
                                    ]}
                                    className="bg-[--color-bg-perpetual-t16]"
                                >
                                    <AppText
                                        fontFamily="medium"
                                        className="text-[--color-text-perpetual] text-center font-[400]"
                                        style={proportStyles.fs12}
                                    >
                                        {t('trade_pricelist_subtab_perpetual')}
                                    </AppText>
                                </View>
                            </View>
                            <View className="flex flex-col items-end">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[14px] font-[600] text-[--color-text]"
                                    useFontForAllLanguages
                                >
                                    {'$' + truncateDecimalTrimZero(item.price, item.pricePrecision)}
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
                                    {item.upDownsScope + '%'}
                                </AppText>
                            </View>
                        </View>
                    )
                }

                if (coType === 2) {
                    return (
                        <View className="flex-1 flex-row items-center justify-between">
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
                                            /USDT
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
                                        /USDT
                                    </AppText>
                                </View>
                            )}
                            <View className="flex flex-col items-end">
                                <AppText
                                    fontFamily="medium"
                                    className="text-[14px] font-[600] text-[--color-text]"
                                    useFontForAllLanguages
                                >
                                    {'$' + truncateDecimalTrimZero(item.price, item.pricePrecision)}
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
                        </View>
                    )
                }

                return null
            },
            [coType, language, t],
        )

        return (
            <View style={forceDark ? CONTRACT_DIALOG_DARK_THEME : undefined}>
                <HeaderComponents
                    onSortChange={onSortChange}
                    activeIndex={activeIndex}
                    favorite={true}
                    hideRwaForRegion={hideRwaForRegion}
                />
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
                                onPressFavorite={handleCanlcelFavorite}
                                onPressItem={(clickedItem) =>
                                    handleSelectContract(String(clickedItem.symbol))
                                }
                            >
                                {renderPageHeader(item)}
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

export default FavoritesListComponents
