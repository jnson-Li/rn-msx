import React, { useCallback } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import ModalAlert from '@/components/ModalAlert'
import AppText from '@/components/AppText'
import { formatNumberWithCommasFixed2 } from '@/utils/utils'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'

const TransferTrialFundTipsSheet = ({
    open,
    onClose,
    onConfirm,
    trialFundAmount = 0,
    contentKey = 'welfare_trial_fund_tips_content',
}) => {
    const { t } = useTranslation()
    const formattedAmount = formatNumberWithCommasFixed2(trialFundAmount, '0.00')

    const handleConfirm = useCallback(() => {
        onConfirm?.()
    }, [onConfirm])

    return (
        <ModalAlert
            visible={open}
            onClose={onClose}
            containerStyle={styles.modalContainer}
            closeOnBackdrop={false}
        >
            <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                <View className="flex-col" style={styles.modalGap}>
                    <View className="flex-row items-center justify-center">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[600]"
                            style={proportStyles.fs18}
                            useFontForAllLanguages
                        >
                            {t('welfare_trial_fund_tips_title')}
                        </AppText>
                    </View>
                    <View className="flex-row">
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[400] leading-normal"
                            style={proportStyles.fs14}
                            useFontForAllLanguages
                        >
                            {t(contentKey, { amount: formattedAmount })}
                        </AppText>
                    </View>
                    <Pressable
                        style={{ marginHorizontal: -ps(24) }}
                        className="flex-row justify-center border-[--color-border-line] border-t"
                        onPress={handleConfirm}
                    >
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] font-[500]"
                            style={[proportStyles.fs16, proportStyles.lh17, styles.modalButtonText]}
                        >
                            {t('account_asset_ok')}
                        </AppText>
                    </Pressable>
                </View>
            </View>
        </ModalAlert>
    )
}

const styles = StyleSheet.create({
    modalContainer: {
        ...proportStyles.br20,
    },
    modalTopSpace: {
        ...proportStyles.pt32,
    },
    modalGap: {
        ...proportStyles.gap24,
    },
    modalButtonText: {
        ...proportStyles.pv15,
        ...proportStyles.ph15,
    },
})

export default TransferTrialFundTipsSheet
