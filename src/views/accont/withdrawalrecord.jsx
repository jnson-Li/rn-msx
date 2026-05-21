import React, { useEffect, useLayoutEffect, useState } from 'react'
import { View, Image, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native'
import AppText from '@/components/AppText'
import { getDepositWithdrawRecord } from '@/api/us-trade'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { useSelector } from 'react-redux'
import { useNavigation } from '@react-navigation/core'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import EmptyDataComponent from '@/components/EmptyDataComponent'
import EmptyDark from '@/assets/images/assetselector/empy_dark.png'
import EmptyLight from '@/assets/images/assetselector/empy_light.png'
export default function WithdrawalRecord() {
    const { t } = useTranslation()
    const navigation = useNavigation()
    const { theme } = useSelector((state) => state.user)
    const [loading, setLoading] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [recodeListPageData, setRecodeListPageData] = useState({
        pageIndex: 1,
        pageSize: 10,
        total: 0,
    })
    const [recodeList, setRecodeList] = useState([])

    useLayoutEffect(() => {
        navigation.setOptions({
            title: t('account_asset_withdraw') + t('account_asset_records'),
        })
    }, [navigation, t])

    const getRecodeList = (pageIndex, pageSize) => {
        setLoading(true)
        // 获取用户的充币和提币记录 1 提现 2 充值
        getDepositWithdrawRecord({
            type: 1,
            pageIndex,
            pageSize,
        })
            .then((res) => {
                const newList = res.data.list || []
                // 判断是否还有更多数据（优先使用 total/count 字段）
                const total = res.data.count || res.data.total || 0
                if (total > 0) {
                    setHasMore(pageIndex * pageSize < total)
                } else {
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
        getRecodeList(nextPageIndex, recodeListPageData.pageSize)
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
                    color: jsTheme[theme].colorTextSubtle,
                    text: t('processing') + `(${t('stonks_estimated_1_15_minutes')})`,
                }
        }
    }

    const renderItem = ({ item }) => {
        const status = getStatusText(item.status)
        return (
            <View className="border-b border-[--color-border-line] bg-[--color-background]">
                <TouchableOpacity
                    className="flex flex-col"
                    style={[
                        proportStyles.ph20,
                        proportStyles.gap8,
                        proportStyles.pt24,
                        proportStyles.pb16,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => {
                        // 详情页如未接入，可后续补路由
                        navigation.navigate('TransactionDetail', {
                            type: 1,
                            ...item,
                        })
                    }}
                >
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={proportStyles.fs16}
                            useFontForAllLanguages
                        >
                            {item.coin}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500]"
                            style={[proportStyles.fs16, { color: '#FF5000' }]}
                            useFontForAllLanguages
                        >
                            -{truncateDecimalTrimZero(Number(item.amount), 6, true)}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="font-[400] text-[--color-text-subtle]"
                            style={proportStyles.fs12}
                            useFontForAllLanguages
                        >
                            {dayjs(item.timestamp).format('YYYY-MM-DD HH:mm')}
                        </AppText>
                        <AppText
                            fontFamily="regular"
                            style={[proportStyles.fs12, { color: status.color }]}
                            className="font-[400]"
                        >
                            {status.text}
                        </AppText>
                    </View>
                </TouchableOpacity>
            </View>
        )
    }

    const colors = jsTheme[theme]

    return (
        <View className="flex-1 bg-[--color-background]" style={proportStyles.pb16}>
            <FlatList
                data={recodeList}
                keyExtractor={(_, index) => `recode-${index}`}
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
