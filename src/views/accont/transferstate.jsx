import React from 'react'
import { View, Text, Image } from 'react-native'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { truncateDecimals2 } from '@/utils/utils'
import { jsTheme } from '@/theme/jstheme'

import success from '@/assets/images/assetselector/success.png'
import other from '@/assets/images/assetselector/other.png'
import Button from '@/components/Button'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scale, verticalScale } from '@/utils/size-matters'

export default function TransferState({ route, navigation }) {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    const record = route.params || {}

    const theme = useSelector((state) => state.user.theme)
    const handleDirect = (from, to) => {
        // 3  资金账户
        // 1  交易账户
        // 5  X Card账户
        if (from == '3' && to == '1')
            return `${t('xcard_funds') + t('stonks_account')} > ${t('tradechart_header_nav_btn_trade') + t('stonks_account')}`
        if (from == '3' && to == '5')
            return `${t('xcard_funds') + t('stonks_account')} > ${t('account_asset_xcard') + t('stonks_account')}`
        if (from == '1' && to == '3')
            return `${t('tradechart_header_nav_btn_trade') + t('stonks_account')} > ${t('xcard_funds') + t('stonks_account')}`
        if (from == '5' && to == '3')
            return `${t('account_asset_xcard') + t('stonks_account')} > ${t('xcard_funds') + t('stonks_account')}`
        if (from == '1' && to == '5')
            return `${t('tradechart_header_nav_btn_trade') + t('stonks_account')} > ${t('account_asset_xcard') + t('stonks_account')}`
        if (from == '5' && to == '1')
            return `${t('account_asset_xcard') + t('stonks_account')} > ${t('tradechart_header_nav_btn_trade')}`
    }

    const renderState = (state) => {
        const STATE_MAP = {
            1: t('stonks_in_progress'),
            2: t('notif_autoscale_title_success'),
        }
        if (state in STATE_MAP) {
            return STATE_MAP[state]
        }
        return t('okd_upload_list_failed')
    }

    return (
        <View className="flex-1 px-[20px] flex-col justify-between">
            <View
                style={{ height: '60%', gap: verticalScale(32) }}
                className="flex w-full flex-col items-center justify-center"
            >
                <View className="flex flex-col items-center">
                    <View
                        style={{ width: scale(70), height: scale(70) }}
                        className="mb-5 flex  items-center justify-center rounded-full bg-[--color-text-green-deep]"
                    >
                        <Image
                            source={record.status == '1' || record.status == '2' ? success : other}
                            className="h-full w-full"
                            resizeMode="contain"
                        />
                    </View>

                    <Text className="mb-2 text-[18px] font-[500] leading-5 text-[--color-text]">
                        {t('account_asset_transferred') +
                            ' ' +
                            truncateDecimals2(record?.toAmt, 2) +
                            ' USDT'}
                    </Text>

                    <Text className="text-center text-[14px] font-[400] leading-4 text-[--color-text-weak]">
                        {handleDirect(record?.fromAcctType, record?.toAcctType)}
                    </Text>
                </View>

                <View className="flex w-full flex-col gap-[16px]">
                    <View className="flex-row justify-between">
                        <Text className="text-[14px] font-[400] text-[--color-text]">
                            {t('account_asset_status')}
                        </Text>
                        <Text
                            className={`text-[14px] font-[500] ${
                                record.status == '1'
                                    ? 'text-[--color-text-warning]'
                                    : record.status == '2'
                                      ? 'text-[--color-text-green-deep]'
                                      : 'text-[--color-text]'
                            }`}
                        >
                            {renderState(record?.status)}
                        </Text>
                    </View>

                    <View className="flex-row flex justify-between">
                        <Text className="text-[14px] font-[400] text-[--color-text]">
                            {t('commonall_text_title_time')}
                        </Text>
                        <Text className="text-[14px] font-[500] text-[--color-text]">
                            {dayjs(record?.applyTime).format('YYYY/MM/DD HH:mm:ss')}
                        </Text>
                    </View>
                </View>
            </View>
            <View
                style={{ paddingBottom: verticalScale(30) + insets.bottom }}
                className="flex justify-center"
            >
                <Button
                    onPress={() => {
                        navigation.navigate('BottomTabs', { screen: 'AccontPage' })
                    }}
                    title={t('stonks_asset')}
                    borderRadius={scale(8)}
                    style={{ backgroundColor: `${theme == 'dark' ? '#bcff2f' : '#000000'}` }}
                    fontColor={`${theme == 'dark' ? '#000' : '#fff'}`}
                ></Button>
            </View>
        </View>
    )
}
