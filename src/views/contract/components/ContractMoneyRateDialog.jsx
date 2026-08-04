import React, { forwardRef, useRef, useState, useCallback, useImperativeHandle } from 'react'
import BottomCard from '@/components/BottomCard'
import Button from '@/components/Button'
import { View } from 'react-native'
import { proportStyles } from '@/styles/proportStyles'
import { truncateDecimals } from '@/utils/utils.js'
import { useTranslation } from 'react-i18next'
import { pubSub } from '@/views/contract/utils/pubsub'
import AppText from '@/components/AppText'
const ContractMoneyRateDialog = forwardRef((props, ref) => {
    const { t } = useTranslation()
    const [unrealizedPnl, setUnrealizedPnl] = useState(0)
    const [moneyRate, setFundingRate] = useState({})
    const unsubscribeRef = useRef(null)
    const bottomSheetRef = useRef(null)

    const handleBottomChanges = useCallback((visable) => {
        if (visable) {
            // 打开
            unsubscribeRef.current = pubSub.subscribe('balanceData', (data) => {
                setUnrealizedPnl(data?.unrealizedPnL)
            })
        } else {
            // 关闭
            if (unsubscribeRef.current) {
                unsubscribeRef.current()
                unsubscribeRef.current = null
            }
        }
    }, [])
    useImperativeHandle(ref, () => ({
        open: (moneyRate) => {
            setFundingRate(moneyRate)
            bottomSheetRef.current?.open()
        },
    }))
    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleBottomChanges}>
            <View className="flex-col" style={[proportStyles.gap12, proportStyles.mb12]}>
                <AppText fontFamily="medium" className="text-[--color-text] font-[600]" style={proportStyles.fs16}>
                    {t('stonks_funding_rate_v2')}
                </AppText>

                <View className="flex-col" style={proportStyles.gap14}>
                    <View className="flex-row items-center justify-between">
                        <AppText fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_period')}
                        </AppText>
                        <AppText fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                        >
                            {moneyRate?.period != null ? moneyRate.period : '--'}
                            {t('stonks_hours')}
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_funding_rate_cap_and_floor')}
                        </AppText>
                        <AppText fontFamily="medium"
                            useFontForAllLanguages
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                        >
                            0.3000% / -0.3000%
                        </AppText>
                    </View>

                    <View className="flex-row items-center justify-between">
                        <AppText fontFamily="medium"
                            className="text-[--color-text-subtle] font-[400]"
                            style={proportStyles.fs14}
                        >
                            {t('stonks_funding_rate')}
                        </AppText>
                        <AppText fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {moneyRate?.fundingRate != null ? moneyRate.fundingRate + '%' : '--%'}
                        </AppText>
                    </View>
                    {/* <View className="flex-row items-center justify-between">
                        <AppText fontFamily="medium" className="text-[--color-text-subtle] font-[400]" style={proportStyles.fs14}>
                            {t('stonks_unrealized_pnl')}
                        </AppText>
                        <AppText fontFamily="medium"
                            className={`font-[600] text-[${unrealizedPnl > 0 ? '--color-text-up' : unrealizedPnl < 0 ? '--color-text-down' : '--color-text-subtle'}]`}
                            style={proportStyles.fs14}
                        >
                            {unrealizedPnl ? truncateDecimals(unrealizedPnl, 2) + ' USD' : '--'}
                        </AppText>
                    </View> */}
                </View>
                {/* 分割线 */}
                <View
                    className="h-[1px] bg-[--color-background-primary100]"
                    style={proportStyles.mv22}
                />
                <AppText fontFamily="medium" className="text-[--color-text] font-[400]" style={proportStyles.fs14}>
                    {t('stonks_desc_text').replaceAll('8', moneyRate?.period ?? '--')}
                </AppText>
            </View>
            <View
                // className=" border-t border-[--color-background-primary100]"
                style={proportStyles.pt20}
            >
                <Button
                    title={t('commonall_filter_btn_apply')}
                    type="black"
                    isRounded
                    fontColor={'#000000'}
                    style={{ backgroundColor: '#BCFF2F' }}
                    onPress={() => {
                        bottomSheetRef.current?.close()
                    }}
                ></Button>
            </View>
        </BottomCard>
    )
})

export default ContractMoneyRateDialog
