import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import AppText from '@/components/AppText'
import FloatingTextInput from '@/components/FloatingTextInput'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatDecimalInput, getDecimalInputMaxLength } from '@/utils/utils'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function TradePriceInputRow({
    value,
    unit = 'USDT',
    pricePrecision = 2,
    onChangeText,
    onBestPricePress,
}) {
    const { t } = useTranslation()

    const handleChangeText = (text) => {
        onChangeText?.(formatDecimalInput(text, pricePrecision))
    }

    return (
        <View style={styles.row}>
            <View style={styles.inputWrap}>
                <FloatingTextInput
                    label={`${t('rwa_price_label')} (${unit})`}
                    value={value}
                    onChangeText={handleChangeText}
                    className="!bg-[--background-color-bg-rh]"
                    containerStyle={styles.priceInput}
                    inputHeight={18}
                    labelStyle={styles.labelStyle}
                    inputFieldProps={{
                        maxLength: getDecimalInputMaxLength(value, pricePrecision),
                    }}
                />
            </View>

            <Pressable onPress={onBestPricePress} style={styles.bestPriceButton}>
                <View
                    className="!bg-[--background-color-bg-rh]"
                    style={styles.bestPriceButtonInner}
                >
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-[500]"
                        style={styles.bestPriceText}
                    >
                        {t('chart_tooltip_triggerprice_lastprice')}
                    </AppText>
                </View>
            </Pressable>
        </View>
    )
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: scaleUp(6),
    },
    inputWrap: {
        flex: 1,
    },
    bestPriceButton: {
        flexShrink: 0,
        marginTop: scaleUpVertical(8),
    },
    bestPriceButtonInner: {
        height: scaleUpVertical(40),
        borderRadius: scaleUp(8),
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: scaleUp(16),
    },
    priceInput: {
        height: scaleUpVertical(40),
        borderRadius: scaleUp(8),
        paddingHorizontal: scaleUp(12),
        marginTop: scaleUp(8),
    },
    labelStyle: {
        fontSize: scaleUpFont(14),
    },
    bestPriceText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
        includeFontPadding: false,
    },
})
