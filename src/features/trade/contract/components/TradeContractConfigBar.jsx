import React, { useRef } from 'react'
import { Pressable, View } from 'react-native'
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
import DottedUnderlineText from '@/views/home/components/DottedUnderlineTextNew'
import { useContractFundingRate } from '@/features/trade/contract/hooks/useContractFundingRate'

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
    const displayMarginMode = marginMode ?? 1
    const displayLeverage = leverage ?? 1
    const displaySymbol = contractType === 1 ? `${symbol}USDT` : symbol

    if (!isShow || !symbol || !contractType) return null

    return (
        <>
            <HStack className="items-center justify-between w-full" style={proportStyles.gap12}>
                <View
                    className="flex-row items-center justify-between"
                    style={[proportStyles.gap12, proportStyles.h40, { width: '60%' }]}
                >
                    <Pressable
                        onPress={() => requireLogin(() => switchMarginRef?.current?.open())}
                        style={[
                            proportStyles.h38,
                            proportStyles.br8,
                            proportStyles.ph12,
                            { width: '60%' },
                        ]}
                        className="flex-row items-center justify-between bg-[--background-color-bg-rh]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={[proportStyles.fs14, { includeFontPadding: false }]}
                        >
                            {displayMarginMode === 1
                                ? t('trade_charts_subtitle_riskreward_crossposition')
                                : t('trade_charts_subtitle_riskreward_isoposition')}
                        </AppText>
                        <Icon
                            size={proportStyles.h16.height}
                            color="--color-text"
                            icon="&#xe638;"
                            style={proportStyles.mt1}
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => requireLogin(() => leverageRef?.current?.open())}
                        style={[
                            proportStyles.h38,
                            proportStyles.br8,
                            proportStyles.ph12,
                            { width: '40%', flexShrink: 1 },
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
                        <Icon
                            size={proportStyles.h16.height}
                            color="--color-text"
                            icon="&#xe638;"
                            style={proportStyles.mt1}
                        />
                    </Pressable>
                </View>

                <Pressable
                    onPress={() => requireLogin(() => moneyRateRef?.current?.open(moneyRate ?? {}))}
                    className="flex-col items-end flex-1 flex-nowrap"
                    style={{ width: '40%' }}
                >
                    <DottedUnderlineText dotColor={jsTheme[theme].colorTextSubtle}>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text-subtle] whitespace-nowrap"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_funding_rate') + '/' + t('stonks_coundown')}
                        </AppText>
                    </DottedUnderlineText>

                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500] truncate"
                        useFontForAllLanguages
                        style={proportStyles.fs12}
                    >
                        {(moneyRate?.fundingRate || 0) + '%'} / {hours}:{minutes}:{seconds}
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
            />
            <TradeContractLeverageDialog
                ref={leverageRef}
                symbol={symbol}
                contractType={contractType}
                marginMode={displayMarginMode}
                leverage={displayLeverage}
                leverTypes={leverTypes}
                onConfirm={onLeverageConfirm}
            />
        </>
    )
}
