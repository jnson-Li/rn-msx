import React, { useCallback, useRef } from 'react'
import { Pressable, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import { HStack } from '@/components/ui'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import TradeContractLeverageDialog from '@/features/trade/contract/components/TradeContractLeverageDialog'
import TradeContractMoneyRateDialog from '@/features/trade/contract/components/TradeContractMoneyRateDialog'
import TradeContractMarginModeDialog from '@/features/trade/contract/components/TradeContractMarginModeDialog'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import { useContractFundingRate } from '@/features/trade/contract/hooks/useContractFundingRate'
import { useBottomSheetArrowAnimation } from '@/features/trade/contract/hooks/useBottomSheetArrowAnimation'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)

const configButtonBaseStyle = {
    // paddingHorizontal: scaleUp(14),
    paddingLeft: scaleUp(14),
    paddingRight: scaleUp(7),
    paddingVertical: scaleUpVertical(5),
    minHeight: scaleUpVertical(30),
    flexShrink: 1,
}

export default function TradeContractConfigBar({
    isShow = true,
    symbol,
    contractType,
    leverTypes,
    marginMode,
    leverage,
    onMarginModeConfirm,
    onLeverageConfirm,
}) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const { requireLogin } = useRequireLogin()
    const { moneyRate, hours, minutes, seconds } = useContractFundingRate({
        symbol,
        contractType,
    })

    const moneyRateRef = useRef(null)
    const switchMarginRef = useRef(null)
    const leverageRef = useRef(null)
    const {
        animatedStyle: marginArrowAnimatedStyle,
        openArrow: openMarginArrow,
        syncArrow: syncMarginArrow,
    } = useBottomSheetArrowAnimation()
    const {
        animatedStyle: leverageArrowAnimatedStyle,
        openArrow: openLeverageArrow,
        syncArrow: syncLeverageArrow,
    } = useBottomSheetArrowAnimation()
    const displayMarginMode = marginMode ?? 1
    const displayLeverage = leverage ?? 1
    const displaySymbol = contractType === 1 ? `${symbol}USDT` : symbol

    const handleOpenMarginModeDialog = useCallback(() => {
        requireLogin(() => {
            openMarginArrow()
            switchMarginRef?.current?.open()
        })
    }, [openMarginArrow, requireLogin])

    const handleOpenLeverageDialog = useCallback(() => {
        requireLogin(() => {
            openLeverageArrow()
            leverageRef?.current?.open()
        })
    }, [openLeverageArrow, requireLogin])

    if (!isShow || !symbol || !contractType) return null

    const openMarginModeText =
        displayMarginMode === 1
            ? t('trade_charts_subtitle_riskreward_crossposition')
            : t('trade_charts_subtitle_riskreward_isoposition')

    return (
        <>
            {/* 与下方下单区 tradeColumn/orderBookColumn 同宽：60%/40% + gap14 + flexShrink */}
            <HStack
                className="items-center justify-between w-full"
                style={{ gap: scaleUp(14) }}
            >
                <View
                    className="flex-row items-center justify-between"
                    style={[
                        proportStyles.gap6,
                        { width: '60%', flexShrink: 1, minWidth: 0 },
                    ]}
                >
                    <Pressable
                        onPress={handleOpenMarginModeDialog}
                        style={[
                            proportStyles.br8,
                            configButtonBaseStyle,
                            { flex: 1, minWidth: 0 },
                        ]}
                        className="flex-row items-center justify-between bg-[--background-color-bg-rh]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            numberOfLines={1}
                            style={[proportStyles.fs14, { includeFontPadding: false }]}
                        >
                            {openMarginModeText}
                        </AppText>
                        <Animated.View style={marginArrowAnimatedStyle}>
                            <Icon
                                size={scaleUp(18)}
                                className="text-[--color-text]"
                                icon="&#xe62a;"
                            />
                        </Animated.View>
                    </Pressable>

                    <Pressable
                        onPress={handleOpenLeverageDialog}
                        style={[
                            proportStyles.br8,
                            configButtonBaseStyle,
                            { width: scaleUp(68), flexShrink: 0 },
                        ]}
                        className="flex-row items-center justify-between bg-[--background-color-bg-rh]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            useFontForAllLanguages
                            style={[proportStyles.fs14, { includeFontPadding: false }]}
                        >
                            {displayLeverage}X
                        </AppText>
                        <Animated.View style={leverageArrowAnimatedStyle}>
                            <Icon
                                size={scaleUp(18)}
                                className="text-[--color-text]"
                                icon="&#xe62a;"
                            />
                        </Animated.View>
                    </Pressable>
                </View>

                <Pressable
                    onPress={() => requireLogin(() => moneyRateRef?.current?.open(moneyRate ?? {}))}
                    className="flex-col items-end flex-nowrap"
                    style={{ width: '40%', flexShrink: 1, minWidth: 0 }}
                >
                    <DashedUnderlineText subtle style={{ marginBottom: scaleUpVertical(2) }}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] whitespace-nowrap"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_funding_rate') + '/' + t('stonks_coundown')}
                        </AppText>
                    </DashedUnderlineText>

                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500] truncate"
                        useFontForAllLanguages
                        style={proportStyles.fs12}
                    >
                        {(moneyRate?.fundingRate == null ? '--' : moneyRate.fundingRate) + '%'} /{' '}
                        {hours}:{minutes}:{seconds}
                    </AppText>
                </Pressable>
            </HStack>

            <TradeContractMoneyRateDialog ref={moneyRateRef} />
            <TradeContractMarginModeDialog
                ref={switchMarginRef}
                symbol={symbol}
                contractType={contractType}
                currentMarginMode={displayMarginMode}
                displaySymbol={displaySymbol}
                onConfirm={onMarginModeConfirm}
                onOpenChange={syncMarginArrow}
            />
            <TradeContractLeverageDialog
                ref={leverageRef}
                symbol={symbol}
                contractType={contractType}
                marginMode={displayMarginMode}
                leverage={displayLeverage}
                leverTypes={leverTypes}
                onConfirm={onLeverageConfirm}
                onOpenChange={syncLeverageArrow}
            />
        </>
    )
}
