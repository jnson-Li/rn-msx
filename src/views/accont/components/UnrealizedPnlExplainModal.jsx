import React from 'react'
import { View, ScrollView, Pressable, Modal, StyleSheet } from 'react-native'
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
 * @param {'spot' | 'wallet'} [props.variant]
 *   - spot: 标题「浮动盈亏」，仅浮动盈亏说明（持仓页）
 *   - wallet: 标题「价值/浮动盈亏」，含价值 + 浮动盈亏说明（交易账户资产列表）
 */
export default function UnrealizedPnlExplainModal({ visible, onClose, variant = 'spot' }) {
    const { t } = useTranslation()
    const isWallet = variant === 'wallet'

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
                        {t(
                            isWallet
                                ? 'account_wallet_col_value_pnl'
                                : 'stonks_unrealized_profit_loss',
                        )}
                    </AppText>
                    <ScrollView
                        style={styles.scroll}
                        showsVerticalScrollIndicator={false}
                        bounces={false}
                    >
                        {isWallet ? (
                            <AppText
                                className="font-[400] text-[--color-text]"
                                style={styles.body}
                                useFontForAllLanguages
                            >
                                {t('account_wallet_value_pnl_modal_p1')}
                            </AppText>
                        ) : null}
                        <LabeledBody
                            label={t('account_wallet_value_pnl_modal_rule_label')}
                            style={isWallet ? styles.bodyGap : null}
                        >
                            {t('account_wallet_value_pnl_modal_rule_text')}
                        </LabeledBody>
                        <LabeledBody
                            label={t('account_wallet_value_pnl_modal_meaning_label')}
                            style={styles.bodyGap}
                        >
                            {t('account_wallet_value_pnl_modal_meaning_text')}
                        </LabeledBody>
                        <LabeledBody
                            label={t('account_wallet_value_pnl_modal_dash_label')}
                            style={styles.bodyGap}
                        >
                            {t('account_wallet_value_pnl_modal_dash_text')}
                        </LabeledBody>
                        <LabeledBody
                            label={t('account_wallet_value_pnl_modal_risk_label')}
                            style={styles.bodyGap}
                        >
                            {t('account_wallet_value_pnl_modal_risk_text')}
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
