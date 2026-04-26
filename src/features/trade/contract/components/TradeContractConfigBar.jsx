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
import ContractLeverageDialog from '@/views/contract/components/ContractLeverageDialog'
import ContractMoneyRateDialog from '@/views/contract/components/ContractMoneyRateDialog'
import ContractSwitchMarginDialog from '@/views/contract/components/ContractSwitchMarginDialog'
import DottedUnderlineText from '@/views/home/components/DottedUnderlineTextNew'
import { useContractFundingRate } from '@/features/trade/contract/hooks/useContractFundingRate'

export default function TradeContractConfigBar({ isShow = true, symbol, contractType }) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const userConfig = useSelector((state) => state.contract.contractUserConfig)
    const { requireLogin } = useRequireLogin()
    const { moneyRate, hours, minutes, seconds } = useContractFundingRate({
        symbol,
        contractType,
    })

    const moneyRateRef = useRef(null)
    const switchMarginRef = useRef(null)
    const leverageRef = useRef(null)

    if (!isShow || !userConfig) return null

    return (
        <>
            <HStack className="items-center justify-between w-full" style={proportStyles.gap12}>
                <View
                    className="flex-row items-center"
                    style={[proportStyles.gap8, { width: '60%' }]}
                >
                    <Pressable
                        onPress={() => requireLogin(() => switchMarginRef?.current?.open())}
                        style={[
                            { width: '50%' },
                            proportStyles.h38,
                            proportStyles.br8,
                            proportStyles.ph16,
                        ]}
                        className="flex-row items-center justify-between bg-[--color-background-primary100]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={[proportStyles.fs14, { includeFontPadding: false }]}
                        >
                            {userConfig?.marginMode === 1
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
                            { width: '40%' },
                            proportStyles.h38,
                            proportStyles.br8,
                            proportStyles.ph16,
                            { includeFontPadding: false },
                        ]}
                        className="flex-row items-center justify-between bg-[--color-background-primary100]"
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            useFontForAllLanguages
                            style={[proportStyles.fs14, { includeFontPadding: false }]}
                        >
                            {userConfig?.leverage || 1}X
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

            <ContractMoneyRateDialog ref={moneyRateRef} />
            <ContractSwitchMarginDialog ref={switchMarginRef} />
            <ContractLeverageDialog ref={leverageRef} />
        </>
    )
}
