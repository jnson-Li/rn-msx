import React, { useEffect, useState } from 'react'
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    FlatList,
    ActivityIndicator,
    StyleSheet,
} from 'react-native'
import { getDepositWithdrawRecord } from '@/api/us-trade'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { truncateDecimalTrimZero } from '@/utils/utils'
import BigNumber from 'bignumber.js'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import RechargeNotReceivedBanner from './components/RechargeNotReceivedBanner'
import { proportStyles } from '@/styles/proportStyles'

import EmptyDark from '@/assets/images/assetselector/empy_dark.png'
import EmptyLight from '@/assets/images/assetselector/empy_light.png'

export default function RechargeRecord() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const { theme } = useSelector((state) => state.user)
    const [recodeList, setRecodeList] = useState([])
    const [loading, setLoading] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [recodeListPageData, setRecodeListPageData] = useState({
        pageIndex: 1,
        pageSize: 10,
        total: 0,
    })

    const getRecodeList = (pageIndex, pageSize) => {
        setLoading(true)
        // 获取用户的充币和提币记录 1 提现 2 充值
        getDepositWithdrawRecord({
            type: 2,
            pageIndex,
            pageSize,
        })
            .then((res) => {
                const newList = res.data.list || []
                // 判断是否还有更多数据
                const total = res.data.count || res.data.total || 0

                if (total > 0) {
                    // 使用 total 字段判断：当前页码 * 每页数量 是否小于总数
                    setHasMore(pageIndex * pageSize < total)
                } else {
                    // 如果没有 total 字段，则根据返回数据长度判断
                    // 如果返回的数据长度小于 pageSize，说明没有更多数据了
                    setHasMore(newList.length === pageSize && newList.length > 0)
                }

                if (pageIndex === 1) {
                    setRecodeList(newList)
                } else {
                    setRecodeList((prevList) => [...prevList, ...newList])
                }
            })
            .finally(() => {
                setLoading(false)
            })
    }

    useEffect(() => {
        getRecodeList(recodeListPageData.pageIndex, recodeListPageData.pageSize)
    }, [])

    const handleLoadMore = () => {
        if (loading || !hasMore) return

        const nextPageIndex = recodeListPageData.pageIndex + 1
        // 先拿到下一页页码，请求接口
        getRecodeList(nextPageIndex, recodeListPageData.pageSize)
        // 再把 pageIndex 存到本地 state，触发下次 onEndReached 时用新的页码
        setRecodeListPageData((prev) => ({
            ...prev,
            pageIndex: nextPageIndex,
        }))
    }

    const getStatusText = (status) => {
        switch (status) {
            case '1':
                return {
                    color: jsTheme[theme].colorTextSubtle,
                    text: t('swaptrade_order_status_succeed'),
                }
            case '2':
                return {
                    color: jsTheme[theme].colorTextError,
                    text: t('okd_upload_list_failed'),
                }
            default:
                return {
                    color: theme === 'dark' ? '#FEAE2B' : '#F6A623',
                    text: t('processing'),
                }
        }
    }

    const formatFeeDisplay = (rate, fixFee) => {
        const hasFixFee = fixFee != null && !new BigNumber(String(fixFee)).isZero()

        if (hasFixFee) {
            const parts = []
            if (rate != null) {
                parts.push(`${new BigNumber(String(rate)).times(100)}%`)
            }
            parts.push(`${new BigNumber(String(fixFee))} USDT`)
            return parts.join(' + ')
        }

        if (rate != null) {
            return `${new BigNumber(String(rate)).times(100)}%`
        }

        return ''
    }

    // 计算实际手续费
    const calcFee = (fee, fixFee) => {
        return new BigNumber(String(fee)).plus(new BigNumber(String(fixFee || 0))).toString()
    }

    const renderItem = ({ item }) => {
        const status = getStatusText(item.status)

        return (
            <TouchableOpacity
                className="bg-[--color-background] flex flex-col"
                style={[proportStyles.mb20, proportStyles.br8, proportStyles.gap8]}
                activeOpacity={0.8}
                onPress={() => {
                    // 这里后续可以接入具体的详情页路由
                    navigation.navigate('TransactionDetail', {
                        type: 2,
                        ...item,
                    })
                }}
            >
                <View className="flex-row items-center justify-between">
                    <Text className="font-[500] text-[--color-text]" style={proportStyles.fs16}>
                        {item.coin}
                    </Text>
                    <Text
                        className="font-[500] text-[--color-text-success]"
                        style={proportStyles.fs16}
                    >
                        +{truncateDecimalTrimZero(Number(item.amount), 6, true)}
                    </Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <Text
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('xcard_recharge_rate')}
                    </Text>
                    <Text className="font-[500] text-[--color-text]" style={proportStyles.fs14}>
                        {formatFeeDisplay(item.feeRate, item.fixFee)}
                    </Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <Text
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('xcard_actual_fee')}
                    </Text>
                    <Text className="font-[500] text-[--color-text]" style={proportStyles.fs14}>
                        {truncateDecimalTrimZero(calcFee(item.fee, item.fixFee), 2)}
                    </Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <Text
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('commonall_enterfield_title_type')}
                    </Text>
                    <Text className="font-[500] text-[--color-text]" style={proportStyles.fs14}>
                        {item.memo ? item.memo : '--'}
                    </Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <Text
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('commonall_text_title_time')}
                    </Text>
                    <Text className="font-[500] text-[--color-text]" style={proportStyles.fs14}>
                        {dayjs(item.timestamp).format('YYYY-MM-DD HH:mm')}
                    </Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <Text
                        className="font-[400] text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('account_asset_status')}
                    </Text>
                    <Text
                        style={[proportStyles.fs14, { color: getStatusText(item.status).color }]}
                        className="font-[500]"
                    >
                        {status.text}
                    </Text>
                </View>

                {/* 交易哈希（可选） */}
                {/* <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-[12px] font-[400] text-[--color-text-subtle]">
                        {t('blockchain_transaction_id')}
                    </Text>
                    <View className="flex-row items-center">
                        <Text className="mr-2 text-sm font-medium text-[--color-text]">
                            {item.tx_hash
                                ? `${item.tx_hash.substring(0, 5)}...${item.tx_hash.substring(
                                      item.tx_hash.length - 5,
                                  )}`
                                : '--'}
                        </Text>
                        <TouchableOpacity
                            className="rounded border border-[--color-border-line] px-2 py-1"
                            onPress={() => {
                                if (!item.tx_hash) return
                                copyText(item.tx_hash).then(() => {
                                    toast.show({
                                        message: t('colisting_share_toast_copied'),
                                        type: 'success',
                                    })
                                })
                            }}
                        >
                            <Text className="text-[--color-text-weak]">Copy</Text>
                        </TouchableOpacity>
                    </View>
                </View> */}

                <View
                    style={[styles.divider, { backgroundColor: jsTheme[theme].colorBorderLine }]}
                />
            </TouchableOpacity>
        )
    }

    const colors = jsTheme[theme]

    if (Array.isArray(recodeList) && recodeList.length === 0 && !loading) {
        return (
            <View
                style={{ height: '80%' }}
                className={` items-center justify-center bg-[--color-background]`}
            >
                <Image
                    source={theme === 'dark' ? EmptyDark : EmptyLight}
                    style={[styles.emptyImage, proportStyles.mb12]}
                    resizeMode="contain"
                />
                <Text className="text-[--color-text-subtle]" style={proportStyles.fs14}>
                    {t('colisting_list_text_nodata')}
                </Text>
            </View>
        )
    }

    return (
        <View
            className="flex-1 bg-[--color-background]"
            style={[proportStyles.ph20, proportStyles.pb16]}
        >
            <RechargeNotReceivedBanner
                onRefresh={() => {
                    setRecodeList([])
                    setRecodeListPageData((prev) => ({ ...prev, pageIndex: 1 }))
                    getRecodeList(1, recodeListPageData.pageSize)
                }}
                refreshing={loading}
            />

            <FlatList
                data={recodeList}
                keyExtractor={(_, index) => `recode-${index}`}
                renderItem={renderItem}
                contentContainerStyle={proportStyles.pb16}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.2}
                showsVerticalScrollIndicator={false}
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
    divider: {
        height: StyleSheet.hairlineWidth,
        ...proportStyles.mt20,
    },
    emptyImage: {
        width: proportStyles.w50.width * 3,
        height: proportStyles.h50.height * 3,
    },
}
