import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppButton from '@/components/AppButton'
import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'

function TradeContractMoneyRateDialog(props, ref) {
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [moneyRate, setFundingRate] = useState({})

    useImperativeHandle(ref, () => ({
        open: (nextMoneyRate) => {
            setFundingRate(nextMoneyRate || {})
            bottomSheetRef.current?.open()
        },
        close: () => bottomSheetRef.current?.close(),
    }))

    return (
        <BottomCard ref={bottomSheetRef}>
            <View className="flex-col">
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600] text-center"
                    style={proportStyles.fs18}
                >
                    {t('stonks_funding_rate_v2')}
                </AppText>

                <View className="flex-col" style={[proportStyles.gap14, proportStyles.mt22]}>
                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_period')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                        >
                            {moneyRate?.period ?? '--'}
                            {t('stonks_hours')}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_funding_rate_cap_and_floor')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                        >
                            {moneyRate?.fundingRateCap ?? '--'} / {moneyRate?.fundingRateFloor ?? '--'}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText
                            fontFamily="regular"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_funding_rate')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {(moneyRate?.fundingRate == null ? '--' : moneyRate.fundingRate) + '%'}
                        </AppText>
                    </View>
                </View>

                <View
                    className="h-[1px] bg-[--color-background-primary100]"
                    style={proportStyles.mv22}
                />
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] leading-normal"
                    style={proportStyles.fs12}
                >
                    {t('stonks_desc_text').replaceAll('8', String(moneyRate?.period ?? '--'))}
                </AppText>
            </View>

            <View style={proportStyles.pt20}>
                <AppButton
                    type="contrast"
                    className="rounded-full"
                    style={proportStyles.h44}
                    onPress={() => {
                        bottomSheetRef.current?.close()
                    }}
                >
                    {t('commonall_filter_btn_apply')}
                </AppButton>
            </View>
        </BottomCard>
    )
}

export default forwardRef(TradeContractMoneyRateDialog)
