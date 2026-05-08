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

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

export default function TradePriceInputRow({
    value,
    unit = 'USDT',
    onChangeText,
    onBestPricePress,
}) {
    const { t } = useTranslation()

    return (
        <View style={styles.row}>
            <View style={styles.inputWrap}>
                <FloatingTextInput
                    label={`${t('rwa_price_label')} (${unit})`}
                    value={value}
                    onChangeText={onChangeText}
                    className="!bg-[--background-color-bg-rh]"
                    containerStyle={styles.priceInput}
                    inputHeight={18}
                    labelStyle={styles.labelStyle}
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
        marginTop: scaleUpVertical(12),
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
        marginTop: scaleUp(12),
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
