import React from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import AppText from '@/components/AppText'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { proportionalScale } from '@/utils/size-matters'
import {
    formatRedeemRecordAmount,
    formatSubscribeRecordAmount,
    getRedeemAmountColorStyle,
    getSubscribeAmountColorStyle,
    SUBSCRIBE_NOT_ALLOTTED_STATUS,
} from '@/views/ipo-record/ipoRecordFormat'

const SUBSCRIBE_STATUS_MAP_DARK = {
    1: { color: 'rgba(255, 255, 255, 0.5)', key: 'ipo_subscribe_detail_success' },
    2: { color: 'rgba(255, 255, 255, 0.5)', key: 'ipo_subscribe_detail_not_allotted' },
}

const SUBSCRIBE_STATUS_MAP_LIGHT = {
    1: { color: '#888888', key: 'ipo_subscribe_detail_success' },
    2: { color: '#888888', key: 'ipo_subscribe_detail_not_allotted' },
}

const REDEEM_SUCCESS_STATUS = {
    dark: { color: 'rgba(255, 255, 255, 0.5)', key: 'ipo_redeem_detail_success' },
    light: { color: '#888888', key: 'ipo_redeem_detail_success' },
}

const ICON_SIZE = proportionalScale(28)

function formatRecordTime(item, recordType = 'subscribe') {
    const rawTime =
        recordType === 'redeem'
            ? item?.redemptionTime ?? item?.ctime ?? item?.timestamp ?? item?.createTime
            : item?.ctime ?? item?.timestamp ?? item?.createTime
    if (!rawTime) return '--'
    return dayjs(rawTime).format('YYYY/MM/DD HH:mm:ss')
}

export default function IpoRecordItem({ item, onPress, recordType = 'subscribe' }) {
    const { t } = useTranslation()
    const theme = useSelector((s) => s.user.theme)
    const isSubscribe = recordType === 'subscribe'
    const statusMap = isSubscribe
        ? theme === 'dark'
            ? SUBSCRIBE_STATUS_MAP_DARK
            : SUBSCRIBE_STATUS_MAP_LIGHT
        : null
    const statusValue = item?.currentStatus ?? item?.status
    const statusInfo = isSubscribe
        ? statusMap[Number(statusValue)] ?? statusMap[SUBSCRIBE_NOT_ALLOTTED_STATUS]
        : theme === 'dark'
          ? REDEEM_SUCCESS_STATUS.dark
          : REDEEM_SUCCESS_STATUS.light
    const amountDisplay = isSubscribe
        ? formatSubscribeRecordAmount(item)
        : formatRedeemRecordAmount(item)
    const subscribeAmountStyle = isSubscribe ? getSubscribeAmountColorStyle(item, styles, amountDisplay) : null
    const amountColorStyle = isSubscribe
        ? subscribeAmountStyle?.style
        : getRedeemAmountColorStyle(theme)
    const amountClassName = isSubscribe ? subscribeAmountStyle?.className : undefined

    return (
        <Pressable
            onPress={onPress}
            className="bg-[--color-background] flex flex-col"
            style={[proportStyles.mb20, proportStyles.gap8]}
        >
            <View className="flex-row items-center" style={proportStyles.gap10}>
                <Blurred3DBadge
                    src={item?.logo || null}
                    symbol={item?.name || item?.symbol || '--'}
                    containerSize={ICON_SIZE}
                    size={ICON_SIZE}
                    circular
                />
                <View className="flex-1 min-w-0 flex-col" style={proportStyles.gap8}>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text]"
                            style={[proportStyles.fs14, styles.recordName]}
                            numberOfLines={1}
                        >
                            {item?.name || item?.symbol || '--'}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className={amountClassName}
                            style={[proportStyles.fs14, amountColorStyle]}
                            useFontForAllLanguages
                        >
                            {amountDisplay}
                        </AppText>
                    </View>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-weak]"
                            style={proportStyles.fs12}
                            useFontForAllLanguages
                        >
                            {formatRecordTime(item, recordType)}
                        </AppText>
                        <AppText
                            fontFamily="regular"
                            style={[proportStyles.fs12, { color: statusInfo.color }]}
                        >
                            {t(statusInfo.key)}
                        </AppText>
                    </View>
                </View>
            </View>
            <View
                style={{
                    ...proportStyles.h1,
                    backgroundColor: jsTheme[theme].colorBorderLine,
                    ...proportStyles.mt12,
                }}
            />
        </Pressable>
    )
}

const styles = StyleSheet.create({
    recordName: {
        flex: 1,
        marginRight: proportionalScale(8),
    },
    recordAmount: {
        color: '#EE4B00',
    },
})
