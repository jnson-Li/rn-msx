import React from 'react'
import { View, ScrollView, Pressable, Modal, StyleSheet, useWindowDimensions } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { proportionalScale, scale, verticalScale } from '@/utils/size-matters'

function LabeledBody({ label, children, style }) {
    return (
        <AppText
            className="font-[400] text-[--color-text]"
            style={[styles.body, style]}
            useFontForAllLanguages
        >
            <AppText
                fontFamily="semibold"
                className="font-[600] text-[--color-text]"
                useFontForAllLanguages
            >
                {label}
            </AppText>
            {children}
        </AppText>
    )
}

/**
 * @param {Object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onClose
 */
export default function CostPriceExplainModal({ visible, onClose }) {
    const { t } = useTranslation()
    const { height: windowHeight } = useWindowDimensions()
    const maxCardHeight = Math.max(verticalScale(320), windowHeight - verticalScale(72))
    const maxScrollHeight = Math.max(verticalScale(160), maxCardHeight - verticalScale(132))

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.root}>
                <Pressable
                    style={[StyleSheet.absoluteFillObject, styles.backdrop]}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel={t('stonks_close')}
                />
                <View
                    className="bg-[--modal-bg-color]"
                    style={[styles.card, { maxHeight: maxCardHeight }]}
                    onStartShouldSetResponder={() => true}
                >
                    <AppText
                        fontFamily="semibold"
                        className="text-center font-[600] text-[--color-text]"
                        style={styles.title}
                        useFontForAllLanguages
                    >
                        {t('stonks_cost_price')}
                    </AppText>
                    <ScrollView
                        style={[styles.scroll, { maxHeight: maxScrollHeight }]}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={true}
                        bounces={false}
                    >
                        <LabeledBody label={t('stonks_cost_price_modal_rule_label')}>
                            {t('stonks_cost_price_modal_rule_text')}
                        </LabeledBody>
                        <AppText
                            className="font-[400] text-[--color-text]"
                            style={[styles.body, styles.formulaGap]}
                            useFontForAllLanguages
                        >
                            {t('stonks_cost_price_modal_formula')}
                        </AppText>
                        <LabeledBody
                            label={t('stonks_cost_price_modal_buy_label')}
                            style={styles.bodyGap}
                        >
                            {t('stonks_cost_price_modal_buy_text')}
                        </LabeledBody>
                        <LabeledBody
                            label={t('stonks_cost_price_modal_dash_label')}
                            style={styles.bodyGap}
                        >
                            {t('stonks_cost_price_modal_dash_text')}
                        </LabeledBody>
                        <LabeledBody
                            label={t('stonks_cost_price_modal_dash_to_num_label')}
                            style={styles.bodyGap}
                        >
                            {t('stonks_cost_price_modal_dash_to_num_text')}
                        </LabeledBody>
                    </ScrollView>
                    <View className="bg-[--color-border-line04]" style={styles.divider} />
                    <Pressable onPress={onClose} style={styles.okBtn} accessibilityRole="button">
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={styles.okText}
                        >
                            {t('account_asset_ok')}
                        </AppText>
                    </Pressable>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    root: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: scale(20),
    },
    card: {
        width: '100%',
        maxWidth: scale(320),
        borderRadius: scale(14),
        paddingTop: verticalScale(20),
        paddingHorizontal: scale(20),
        overflow: 'hidden',
        zIndex: 1,
        flexShrink: 1,
    },
    title: {
        fontSize: proportionalScale(16),
        lineHeight: verticalScale(24),
        marginBottom: verticalScale(14),
    },
    scroll: {
        maxHeight: verticalScale(320),
    },
    scrollContent: {
        paddingBottom: verticalScale(4),
    },
    body: {
        fontSize: proportionalScale(14),
        lineHeight: verticalScale(22),
    },
    formulaGap: {
        marginTop: verticalScale(4),
    },
    bodyGap: {
        marginTop: verticalScale(12),
    },
    divider: {
        height: 1,
        marginTop: verticalScale(16),
        marginHorizontal: scale(-20),
    },
    okBtn: {
        paddingVertical: verticalScale(14),
        alignItems: 'center',
        justifyContent: 'center',
    },
    okText: {
        fontSize: proportionalScale(16),
        lineHeight: verticalScale(22),
    },
})
