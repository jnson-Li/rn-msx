import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import { getTrialFundSummary } from '@/api/contract'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'

const AvailableBalanceBottomSheet = forwardRef(({ availableBalanceText }, ref) => {
    const { t } = useTranslation()
    const bottomSheetRef = useRef(null)
    const [trialFundData, setTrialFundData] = useState(null)

    useImperativeHandle(ref, () => ({
        open: () => bottomSheetRef.current?.open(),
        close: () => bottomSheetRef.current?.close(),
    }))

    const handleChanges = useCallback((visible) => {
        if (visible) {
            getTrialFundSummary()
                .then((res) => {
                    if (res?.data) {
                        console.log('getTrialFundSummary', res.data)
                        setTrialFundData(res.data)
                    }
                })
                .catch(() => {})
        } else {
            setTrialFundData(null)
        }
    }, [])

    return (
        <BottomCard ref={bottomSheetRef} handleChanges={handleChanges} scrollEnabled={false}>
            <View>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[600] text-center"
                    style={[proportStyles.fs16, styles.title]}
                >
                    {t('account_asset_available')}
                </AppText>

                <View style={styles.row}>
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('account_asset_available')}
                    </AppText>
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text]"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {availableBalanceText || '0'}
                    </AppText>
                </View>

                <View style={styles.row}>
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text-subtle]"
                        style={proportStyles.fs14}
                    >
                        {t('welfare_trial_fund_remaining')}
                    </AppText>
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text]"
                        style={proportStyles.fs14}
                        useFontForAllLanguages
                    >
                        {formatNumberWithCommasFixed2(trialFundData?.remainingTrialFund, '0.00')}
                    </AppText>
                </View>

                <AppText
                    fontFamily="regular"
                    className="text-[--color-text-subtle]"
                    style={[proportStyles.fs12, styles.desc]}
                >
                    {t('welfare_available_balance_desc')}
                </AppText>

                <AppButton
                    type="contrast"
                    className="rounded-full"
                    style={[proportStyles.h44, styles.btn]}
                    onPress={() => bottomSheetRef.current?.close()}
                >
                    {t('account_asset_ok')}
                </AppButton>
            </View>
        </BottomCard>
    )
})

export default AvailableBalanceBottomSheet

const styles = StyleSheet.create({
    title: {
        marginBottom: ps(20),
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: ps(12),
    },
    desc: {
        marginTop: ps(4),
        marginBottom: ps(20),
        lineHeight: ps(18),
    },
    btn: {
        marginBottom: ps(8),
    },
})
