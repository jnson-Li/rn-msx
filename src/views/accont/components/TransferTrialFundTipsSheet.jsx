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
}) => {
    const { t } = useTranslation()

    const handleConfirm = useCallback(() => {
        onConfirm?.()
    }, [onConfirm])

    return (
        <ModalAlert
            visible={open}
            onClose={onClose}
            containerStyle={styles.modalContainer}
            closeOnBackdrop={true}
        >
            <View style={[proportStyles.ph24, styles.modalTopSpace]}>
                <View className="flex-col" style={styles.modalGap}>
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text] leading-normal"
                        style={[proportStyles.fs14]}
                        useFontForAllLanguages
                    >
                        {t('welfare_trial_fund_tips_confirm_line1')}
                        <AppText
                            fontFamily="medium"
                            className="text-[--color-text] leading-normal"
                            style={[proportStyles.fs14]}
                            useFontForAllLanguages
                        >
                            {t('welfare_trial_fund_tips_confirm_line2')}
                        </AppText>
                        {t('welfare_trial_fund_tips_confirm_line3')}
                    </AppText>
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
                            {t('stonks_got_it')}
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
