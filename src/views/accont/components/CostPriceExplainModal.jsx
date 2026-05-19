import React from 'react'
import { View, ScrollView, Pressable, Modal, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { proportionalScale, scale, verticalScale } from '@/utils/size-matters'

/**
 * @param {Object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onClose
 */
export default function CostPriceExplainModal({ visible, onClose }) {
    const { t } = useTranslation()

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
                    style={styles.card}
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
                        style={styles.scroll}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        <AppText
                            className="font-[400] text-[--color-text]"
                            style={styles.body}
                            useFontForAllLanguages
                        >
                            {t('stonks_cost_price_modal_p1')}
                        </AppText>
                        <AppText
                            fontFamily="medium"
                            className="font-[500] text-[--color-text]"
                            style={[styles.body, styles.bodyGap]}
                            useFontForAllLanguages
                        >
                            {t('stonks_cost_price_modal_formula')}
                        </AppText>
                        <AppText
                            className="font-[400] text-[--color-text]"
                            style={[styles.body, styles.bodyGap]}
                            useFontForAllLanguages
                        >
                            {t('stonks_cost_price_modal_formula_update')}
                        </AppText>
                        <AppText
                            className="font-[400] text-[--color-text]"
                            style={[styles.body, styles.bodyGap]}
                            useFontForAllLanguages
                        >
                            {t('stonks_cost_price_modal_p4')}
                        </AppText>
                    </ScrollView>
                    <View className="bg-[--color-border-header]" style={styles.divider} />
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
    },
    title: {
        fontSize: proportionalScale(16),
        lineHeight: verticalScale(24),
        marginBottom: verticalScale(14),
    },
    scroll: {
        maxHeight: verticalScale(320),
    },
    body: {
        fontSize: proportionalScale(14),
        lineHeight: verticalScale(22),
    },
    bodyGap: {
        marginTop: verticalScale(12),
    },
    divider: {
        height: StyleSheet.hairlineWidth,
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
