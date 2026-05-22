import React, { useEffect, useRef } from 'react'
import { View, StyleSheet } from 'react-native'
import AppText from '@/components/AppText'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import Button from '@/components/Button'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { proportStyles } from '@/styles/proportStyles'
import LottieView from 'lottie-react-native'
import { ps } from '@/utils/size-matters'
import finishSmallDark from '@/assets/lottie/finish/small/finish_small_dark.json'
import finishSmallLight from '@/assets/lottie/finish/small/finish_small_light.json'

export default function TransferState({ route, navigation }) {
    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()

    const record = route.params || {}

    const theme = useSelector((state) => state.user.theme)
    const isEnglish = (i18n.resolvedLanguage || i18n.language) === 'en'
    const joinAccountLabel = (labelKey) =>
        `${t(labelKey)}${isEnglish ? ' ' : ''}${t('stonks_account')}`
    const animationRef = useRef(null)
    const finishSmallSource = theme === 'dark' ? finishSmallDark : finishSmallLight

    useEffect(() => {
        animationRef.current?.play()
    }, [finishSmallSource])

    const handleDirect = (from, to) => {
        // 3  资金账户
        // 1  交易账户
        // 5  X Card账户
        if (from == '3' && to == '1')
            return `${joinAccountLabel('xcard_funds')} > ${joinAccountLabel('tradechart_header_nav_btn_trade')}`
        if (from == '3' && to == '5')
            return `${joinAccountLabel('xcard_funds')} > ${joinAccountLabel('account_asset_xcard')}`
        if (from == '1' && to == '3')
            return `${joinAccountLabel('tradechart_header_nav_btn_trade')} > ${joinAccountLabel('xcard_funds')}`
        if (from == '5' && to == '3')
            return `${joinAccountLabel('account_asset_xcard')} > ${joinAccountLabel('xcard_funds')}`
        if (from == '1' && to == '5')
            return `${joinAccountLabel('tradechart_header_nav_btn_trade')} > ${joinAccountLabel('account_asset_xcard')}`
        if (from == '5' && to == '1')
            return `${joinAccountLabel('account_asset_xcard')} > ${t('tradechart_header_nav_btn_trade')}`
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
        <View className="flex-col justify-between flex-1" style={proportStyles.ph20}>
            <View
                style={[proportStyles.gap32, { height: '60%' }]}
                className="flex flex-col items-center justify-center w-full"
            >
                <View className="flex flex-col items-center">
                    <LottieView
                        ref={animationRef}
                        source={finishSmallSource}
                        style={[styles.successImage, proportStyles.mb24]}
                        resizeMode="contain"
                        autoPlay={false}
                        loop={false}
                    />

                    <AppText
                        fontFamily="medium"
                        className="font-[500] text-[--color-text]"
                        style={[proportStyles.mb16, proportStyles.fs18, proportStyles.lh20]}
                        useFontForAllLanguages
                    >
                        {t('account_asset_transferred') +
                            ' ' +
                            formatNumberWithCommasFixed2(record?.toAmt, '0.00') +
                            ' USDT'}
                    </AppText>

                    <AppText
                        fontFamily="medium"
                        className="text-center font-[400] leading-normal text-[--color-text-weak]"
                        style={[proportStyles.fs16]}
                    >
                        {handleDirect(record?.fromAcctType, record?.toAcctType)}
                    </AppText>
                </View>

                <View className="flex flex-col w-full" style={proportStyles.gap16}>
                    <View className="flex-row justify-between">
                        <AppText
                            fontFamily="medium"
                            className="font-[400] leading-normal text-[--color-text]"
                            style={proportStyles.fs16}
                        >
                            {t('account_asset_status')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className={`font-[500] leading-normal ${
                                record.status == '1'
                                    ? 'text-[--color-text-warning]'
                                    : record.status == '2'
                                      ? 'text-[--color-text-green-deep]'
                                      : 'text-[--color-text]'
                            }`}
                            style={proportStyles.fs16}
                        >
                            {renderState(record?.status)}
                        </AppText>
                    </View>

                    <View className="flex flex-row justify-between">
                        <AppText
                            fontFamily="medium"
                            className="font-[400] text-[--color-text] leading-normal"
                            style={proportStyles.fs16}
                        >
                            {t('commonall_text_title_time')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text] leading-normal"
                            style={proportStyles.fs16}
                            useFontForAllLanguages
                        >
                            {dayjs(record?.applyTime).format('YYYY/MM/DD HH:mm:ss')}
                        </AppText>
                    </View>
                </View>
            </View>
            <View
                style={{ paddingBottom: proportStyles.pb30.paddingBottom + insets.bottom }}
                className="flex justify-center"
            >
                <Button
                    onPress={() => {
                        navigation.navigate('BottomTabs', { screen: 'AccontPage' })
                    }}
                    title={t('account_asset_return_to_wallet')}
                    borderRadius={proportStyles.br22.borderRadius}
                    style={{ backgroundColor: `${theme == 'dark' ? '#bcff2f' : '#000000'}` }}
                    fontColor={`${theme == 'dark' ? '#000' : '#fff'}`}
                ></Button>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    successImage: {
        width: ps(72),
        height: ps(72),
    },
})
