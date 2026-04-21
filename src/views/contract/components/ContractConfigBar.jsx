import { View, Pressable } from 'react-native'
import { HStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { useEffect, useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { useIsFocused } from '@react-navigation/native'
import { getContractFundingRate } from '@/api/contract'
import { useCountDown } from '@/hooks/useCountDown'
import DottedUnderlineText from '@/views/home/components/DottedUnderlineTextNew'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import ContractMoneyRateDialog from '@/views/contract/components/ContractMoneyRateDialog'
import ContractSwitchMarginDialog from '@/views/contract/components/ContractSwitchMarginDialog'
import ContractLeverageDialog from '@/views/contract/components/ContractLeverageDialog'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import AppText from '@/components/AppText'

const ContractConfigBar = ({ isShow = true }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const userConfig = useSelector((state) => state.contract.contractUserConfig)
    const currentContract = useSelector((state) => state.contract.currentContract)
    const isFocused = useIsFocused()
    const { requireLogin } = useRequireLogin()

    const moneyRateRef = useRef(null)
    const switchMarginRef = useRef(null)
    const leverageRef = useRef(null)
    const countdownTimeoutRef = useRef(null)

    const [moneyRate, setMoneyRate] = useState({})

    const { hours, minutes, seconds } = useCountDown(moneyRate?.fundingTime || 0, true)

    const fetchFundingRate = useCallback(async () => {
        if (!isFocused) return
        if (!currentContract?.symbol || !currentContract?.type) return

        try {
            const res = await getContractFundingRate({
                coType: currentContract.type,
                symbol: String(currentContract.symbol),
            })
            if (res?.data) {
                setMoneyRate(res.data)
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('fetchFundingRate error:', err)
            }
        }
    }, [currentContract?.symbol, currentContract?.type, isFocused])

    useEffect(() => {
        if (currentContract?.symbol) {
            fetchFundingRate()
        }
    }, [currentContract?.symbol, fetchFundingRate])

    useEffect(() => {
        if (hours > 0 || minutes > 0 || seconds > 1) return

        const isZero = (v) => v === 0 || v === '0' || v === '00'
        if (isZero(hours) && isZero(minutes) && isZero(seconds) && moneyRate?.fundingTime) {
            if (countdownTimeoutRef.current) clearTimeout(countdownTimeoutRef.current)
            countdownTimeoutRef.current = setTimeout(() => {
                fetchFundingRate()
            }, 1000)
        }
    }, [hours, minutes, seconds, moneyRate?.fundingTime, fetchFundingRate])

    useEffect(() => {
        if (!isFocused) return
        return () => {
            if (countdownTimeoutRef.current) clearTimeout(countdownTimeoutRef.current)
        }
    }, [isFocused])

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
                        <AppText fontFamily="medium"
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
                        <AppText fontFamily="medium"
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
                        <AppText fontFamily="medium"
                            className="text-[--color-text-subtle] whitespace-nowrap"
                            style={proportStyles.fs12}
                        >
                            {t('stonks_funding_rate') + '/' + t('stonks_coundown')}
                        </AppText>
                    </DottedUnderlineText>

                    <AppText fontFamily="medium"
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

export default ContractConfigBar
