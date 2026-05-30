import React, { forwardRef, useImperativeHandle, useRef } from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import BottomCard from '@/components/BottomCard'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'

function formatAmountForDisplay(amount, amountText) {
    return Number(amount) === 0 ? '0.00' : amountText
}

const AvailableBalanceBottomSheet = forwardRef(
    (
        { availableBalance, availableBalanceText, remainingTrialFund, remainingTrialFundText },
        ref,
    ) => {
        const { t } = useTranslation()
        const bottomSheetRef = useRef(null)

        useImperativeHandle(ref, () => ({
            open: () => bottomSheetRef.current?.open(),
            close: () => bottomSheetRef.current?.close(),
        }))

        return (
            <BottomCard ref={bottomSheetRef} scrollEnabled={false}>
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
                            {formatAmountForDisplay(availableBalance, availableBalanceText)}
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
                            {formatAmountForDisplay(remainingTrialFund, remainingTrialFundText)}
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
    },
)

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
