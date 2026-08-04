import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { WarningIcon2 } from '@/assets/icon'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'

const TransferTrialFundTipsBanner = () => {
    const { t } = useTranslation()

    return (
        <View
            className="flex-row items-start bg-[#FCEEEF]"
            style={[
                styles.trialFundBanner,
                proportStyles.mb16,
                { marginHorizontal: -proportStyles.ph20.paddingHorizontal },
            ]}
        >
            <View style={{ alignSelf: 'flex-start', marginTop: ps(1) }}>
                <WarningIcon2 color={'#FF5000'} />
            </View>
            <AppText
                fontFamily="regular"
                className="flex-1 leading-normal"
                style={[proportStyles.fs12, proportStyles.ml6, { color: '#FF5000' }]}
                useFontForAllLanguages
            >
                {t('withdrawal_trial_fund_position_tips')}
            </AppText>
        </View>
    )
}

const styles = StyleSheet.create({
    trialFundBanner: {
        ...proportStyles.br8,
        ...proportStyles.p12,
    },
})

export default TransferTrialFundTipsBanner
