import React, { useEffect, useLayoutEffect, useState } from 'react'
import { View, Text, Image, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { getTransferRecord } from '@/api/xcard.js'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import { verticalScale } from '@/utils/size-matters'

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
        if (from == '3' && to == '1')
            return `(${t('xcard_funds')} > ${t('tradechart_header_nav_btn_trade')})`
        if (from == '3' && to == '5') return `(${t('xcard_funds')} > ${t('account_asset_xcard')})`
        if (from == '1' && to == '3')
            return `(${t('tradechart_header_nav_btn_trade')} > ${t('xcard_funds')})`
        if (from == '5' && to == '3') return `(${t('account_asset_xcard')} > ${t('xcard_funds')})`
        if (from == '1' && to == '5')
            return `(${t('tradechart_header_nav_btn_trade')} > ${t('account_asset_xcard')})`
        if (from == '5' && to == '1')
            return `(${t('account_asset_xcard')} > ${t('tradechart_header_nav_btn_trade')})`
        return ''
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

    const renderItem = ({ item, index }) => {
        return (
            <TouchableOpacity
                activeOpacity={0.8}
                className="mb-5 rounded-lg bg-[--color-background] flex flex-col gap-[8px]"
                onPress={() => {
                    navigation.navigate('TransferState', item)
                }}
            >
                <View className="flex-row justify-between">
                    <Text className="text-[14px] font-[500] text-[--color-text]">
                        {t('account_asset_transfer') +
                            handleDirect(item.fromAcctType, item.toAcctType)}
                    </Text>
                    <Text className="text-[14px] font-[500] text-[--color-text]">
                        {item.toAmt + ' USD'}
                    </Text>
                </View>
                <View className="flex-row justify-between">
                    <Text className="text-[12px] font-[400] text-[--color-text-weak]">
                        {dayjs(item.applyTime).format('YYYY/MM/DD HH:mm:ss')}
                    </Text>
                    <Text className="text-[12px] font-[400] text-[--color-text]">
                        {renderState(item.status)}
                    </Text>
                </View>
                <View
                    style={{
                        height: 1,
                        backgroundColor: jsTheme[theme].colorBorderLine,
                        marginTop: verticalScale(12),
                    }}
                />
            </TouchableOpacity>
        )
    }

    const colors = jsTheme[theme]

    if (Array.isArray(recordList) && recordList.length === 0 && !loading) {
        return (
            <View
                style={{ height: '80%' }}
                className="items-center justify-center bg-[--color-background]"
            >
                <Image
                    source={theme === 'dark' ? EmptyDark : EmptyLight}
                    className="mb-3 h-[150px] w-[150px]"
                    resizeMode="contain"
                />
                <Text className="text-sm text-[--color-text-subtle]">
                    {t('swaptrade_history_text_no_record')}
                </Text>
            </View>
        )
    }

    return (
        <View className="flex-1 bg-[--color-background] px-5 pb-4">
            <FlatList
                data={recordList}
                keyExtractor={(_, index) => `transfer-${index}`}
                renderItem={renderItem}
                contentContainerClassName="pb-4"
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.2}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={
                    loading && hasMore ? (
                        <View className="items-center justify-center py-3">
                            <ActivityIndicator size="small" color={colors.colorTextSubtle} />
                        </View>
                    ) : null
                }
            />
        </View>
    )
}
