import React from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import { proportStyles } from '@/styles/proportStyles'

export default function TradePerpetualBadge({ label }) {
    const { t } = useTranslation()

    return (
        <View
            style={[proportStyles.pv2, proportStyles.ph6, proportStyles.br4]}
            className="bg-[--color-bg-perpetual-t16]"
        >
            <AppText
                fontFamily="medium"
                className="text-[--color-text-perpetual] text-center font-[400]"
                style={proportStyles.fs12}
            >
                {label || t('trade_pricelist_subtab_perpetual')}
            </AppText>
        </View>
    )
}
