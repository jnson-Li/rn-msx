import React, { useEffect, useMemo } from 'react'
import { View, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import { emitter } from '@/utils/bus'
import { pubSub } from '@/views/contract/utils/pubsub'
import { KLinePage } from '../../KLine'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { proportionalVerticalScale, proportionalFontScale } from '@/utils/size-matters'
import { getDetailPageColors } from '@/theme/detailTheme'

const EDGE_BACK_GESTURE_WIDTH = 28

const normalizeSymbol = (value) => String(value || '').replace(/\.M$/i, '')

const getMessageSymbol = (data) => {
    const messageSymbol = String(data?.symbol || '')
    const colonSymbol = messageSymbol.split(':')?.[1]

    if (colonSymbol) return normalizeSymbol(colonSymbol)

    const parts = messageSymbol.split('_')
    if (parts.length >= 3) return normalizeSymbol(parts[1])

    return normalizeSymbol(messageSymbol)
}

export default function Stonk100Details({
    onChangeTradePress,
    contractInfo,
    hideTradeButton = false,
}) {
    const { t } = useTranslation()
    const currentContract = contractInfo
    const insets = useSafeAreaInsets()
    // 跟随全局主题：底部「未上线」条原来写死深色，浅色页面上是一条突兀的黑条
    const theme = useSelector((state) => state.user.theme)
    const colors = useMemo(() => getDetailPageColors(theme), [theme])
    useEffect(() => {
        const unsubscribe = pubSub.subscribe(
            'RealTimeData',
            (data) => {
                if (
                    currentContract?.symbol &&
                    getMessageSymbol(data) !== normalizeSymbol(currentContract.symbol)
                ) {
                    return
                }

                emitter.emit('kline', data)
                // dispatch(setGoodsRWA(data))
            },
            { immediate: false },
        )
        return () => {
            unsubscribe()
        }
    }, [currentContract?.symbol])
    return (
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>
            {currentContract?.symbol && currentContract?.type ? (
                <View style={styles.klineWrap}>
                    <KLinePage
                        key={`${currentContract.symbol}-${currentContract.type}`}
                        symbol={currentContract.symbol}
                        type={currentContract.type}
                        isContract={true}
                        pricePrecision={currentContract?.pricePrecision}
                    />
                    <View
                        pointerEvents="auto"
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        style={styles.edgeBackGestureArea}
                    />
                </View>
            ) : (
                <View style={{ flex: 1 }} />
            )}

            {!hideTradeButton ? (
                <AppButton
                    style={styles.authButton}
                    textStyle={styles.authButtonText}
                    textClassName=""
                    onPress={() => {
                        onChangeTradePress()
                    }}
                    // 原来的 darkdeal 在浅色主题下是白底白字，等于按钮消失
                    type="contrast"
                >
                    {t('commonall_modal_btn_trade')}
                </AppButton>
            ) : (
                <View
                    style={[styles.spotDisabledBar, { backgroundColor: colors.primary100 }]}
                    pointerEvents="none"
                    accessibilityRole="text"
                    accessibilityState={{ disabled: true }}
                >
                    <AppText
                        fontFamily="medium"
                        style={[styles.spotDisabledBarText, { color: colors.subtleText }]}
                        useFontForAllLanguages
                    >
                        {t('spot_crypto_not_yet_listed')}
                    </AppText>
                </View>
            )}
        </View>
    )
}
const styles = StyleSheet.create({
    klineWrap: {
        flex: 1,
    },
    edgeBackGestureArea: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: EDGE_BACK_GESTURE_WIDTH,
        zIndex: 10,
        elevation: 10,
        backgroundColor: 'transparent',
    },
    authButton: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
    },
    authButtonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    /** 现货数字货币详情：与稿面一致的不可点底部条（非按钮，避免误触） */
    spotDisabledBar: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
        // 底色/文字色改由 getDetailPageColors 下发（深色值与原来的 #333333 /
        // rgba(255,255,255,0.5) 完全一致，所以深色模式表现不变）
        alignItems: 'center',
        justifyContent: 'center',
    },
    spotDisabledBarText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
})
