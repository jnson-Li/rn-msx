import React, { useEffect, useLayoutEffect, useState } from 'react'
import { View, Image, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native'
import AppText from '@/components/AppText'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { getTransferRecord } from '@/api/xcard.js'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import { truncateDecimalTrimZero, formatNumberWithCommasFixed2 } from '@/utils/utils'

import EmptyLight from '@/assets/images/assetselector/empy_light.png'
import EmptyDark from '@/assets/images/assetselector/empy_dark.png'

export default function TransferRecord() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const [recordList, setRecordList] = useState([])
    const { theme } = useSelector((state) => state.user)

    const [loading, setLoading] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [pageIndex, setPageIndex] = useState(1)
    const pageSize = 15

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('account_asset_transfer') + t('account_asset_records'),
        })
    }, [navigation, t])

    const fetchGetTransferRecord = (nextPageIndex) => {
        setLoading(true)
        return getTransferRecord({
            PageIndex: nextPageIndex,
            PageSize: pageSize,
        })
            .then((res) => {
                const newList = res.data.list || []
                const total = res.data.count || res.data.total || 0
                if (total > 0) {
                    setHasMore(nextPageIndex * pageSize < total)
                } else {
                    setHasMore(newList.length === pageSize && newList.length > 0)
                }

                if (nextPageIndex === 1) {
                    setRecordList(newList)
                } else {
                    setRecordList((prevList) => [...prevList, ...newList])
                }
                setLoading(false)
                return newList
            })
            .catch((err) => {
                console.log('获取划转记录失败', err)
                setLoading(false)
                setHasMore(false)
            })
    }

    useEffect(() => {
        fetchGetTransferRecord(1)
    }, [])

    const handleLoadMore = () => {
        if (loading || !hasMore) return

        const nextPageIndex = pageIndex + 1
        fetchGetTransferRecord(nextPageIndex)
        setPageIndex(nextPageIndex)
    }
    const handleDirect = (from, to) => {
        // 3  资金账户
        // 1  交易账户
        // 5  X Card账户
        const map = {
            3: t('xcard_funding'),
            1: t('account_asset_trading'),
            5: t('account_asset_xcard'),
            14: t('account_asset_third_party_app'),
            15: t('account_asset_third_party_app'),
        }
        return { from: map[from] ?? '', to: map[to] ?? '' }
    }

    const renderState = (state) => {
        const STATE_MAP = {
            1: t('stonks_in_progress'),
            2: t('swaptrade_order_status_succeed'),
        }
        if (state in STATE_MAP) {
            return STATE_MAP[state]
        }
        return t('okd_upload_list_failed')
    }

    const renderItem = ({ item }) => {
        const direction = handleDirect(
            item.fromAcctType || item.category,
            item.toAcctType || item.category,
        )
        return (
            <TouchableOpacity
                activeOpacity={0.8}
                className="bg-[--color-background] flex flex-col"
                style={[proportStyles.mb20, proportStyles.br8, proportStyles.gap8]}
                onPress={() => {
                    navigation.navigate('TransferState', item)
                }}
            >
                <View className="flex-row justify-between">
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs14}
                        >
                            {direction.from}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs14}
                        >
                            {' -> '}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs14}
                        >
                            {direction.to}
                        </AppText>
                    </View>
                    <AppText
                        fontFamily="medium"
                        className="font-[500] text-[--color-text]"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatNumberWithCommasFixed2(item.toAmt, '0.00') + ' USDT'}
                    </AppText>
                </View>
                <View className="flex-row justify-between">
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text-weak]"
                        style={proportStyles.fs12}
                        useFontForAllLanguages
                    >
                        {dayjs(item.applyTime).format('YYYY/MM/DD HH:mm:ss')}
                    </AppText>
                    <AppText
                        fontFamily="medium"
                        className="font-[400] text-[--color-text]"
                        style={proportStyles.fs12}
                    >
                        {renderState(item.status)}
                    </AppText>
                </View>
                <View
                    style={{
                        ...proportStyles.h1,
                        backgroundColor: jsTheme[theme].colorBorderLine,
                        ...proportStyles.mt12,
                    }}
                />
            </TouchableOpacity>
        )
    }

    const colors = jsTheme[theme]

    // if (Array.isArray(recordList) && recordList.length === 0 && !loading) {
    //     return (
    //         <View
    //             style={{ height: '80%' }}
    //             className="items-center justify-center bg-[--color-background]"
    //         >
    //             <Image
    //                 source={theme === 'dark' ? EmptyDark : EmptyLight}
    //                 style={[styles.emptyImage, proportStyles.mb12]}
    //                 resizeMode="contain"
    //             />
    //             <AppText
    //                 fontFamily="medium"
    //                 className="text-[--color-text-subtle]"
    //                 style={proportStyles.fs14}
    //             >
    //                 {t('common_no_related_data')}
    //             </AppText>
    //         </View>
    //     )
    // }

    return (
        <View
            className="flex-1 mt-4 bg-[--color-background]"
            style={[proportStyles.ph20, proportStyles.pb16]}
        >
            <FlatList
                data={recordList}
                keyExtractor={(_, index) => `transfer-${index}`}
                renderItem={renderItem}
                contentContainerStyle={[proportStyles.pb16, { flexGrow: 1 }]}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.2}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    !loading ? (
                        <View
                            style={{ flex: 1 }}
                            className="items-center justify-center bg-[--color-background]"
                        >
                            <EmptyDataComponent
                                showEmpty={true}
                                customText={t('common_no_related_data')}
                            />
                        </View>
                    ) : null
                }
                ListFooterComponent={
                    loading && hasMore ? (
                        <View className="items-center justify-center" style={proportStyles.pv12}>
                            <ActivityIndicator size="small" color={colors.colorTextSubtle} />
                        </View>
                    ) : null
                }
            />
        </View>
    )
}

const styles = {
    emptyImage: {
        width: proportStyles.w50.width * 3,
        height: proportStyles.h50.height * 3,
    },
}
