import React, { useMemo } from 'react'
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Image,
    ScrollView,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { getOAuthModalColors, type OAuthModalThemeMode } from './oauthModalTheme'
import type { AppDisplayInfo } from './types'

interface OAuthModalProps {
    visible: boolean
    mode?: 'oauth' | 'privacy'
    appInfo: AppDisplayInfo | null
    loading: boolean
    onConfirm: () => void
    onCancel: () => void
    theme?: OAuthModalThemeMode
}

export function OAuthModal({
    visible,
    mode = 'oauth',
    appInfo,
    loading,
    onConfirm,
    onCancel,
    theme = 'dark',
}: OAuthModalProps) {
    const { t } = useTranslation()
    const colors = useMemo(() => getOAuthModalColors(theme), [theme])

    const themedStyles = useMemo(
        () =>
            StyleSheet.create({
                overlay: {
                    ...baseStyles.overlay,
                    backgroundColor: colors.overlay,
                },
                card: {
                    ...baseStyles.card,
                    backgroundColor: colors.oauthCard,
                },
                appName: {
                    ...baseStyles.appName,
                    color: colors.oauthTitle,
                },
                subtitle: {
                    ...baseStyles.subtitle,
                    color: colors.oauthSubtitle,
                },
                bullet: {
                    ...baseStyles.bullet,
                    color: colors.oauthBullet,
                },
                permText: {
                    ...baseStyles.permText,
                    color: colors.oauthPermText,
                },
                description: {
                    ...baseStyles.description,
                    color: colors.oauthDescription,
                },
                tip: {
                    ...baseStyles.tip,
                    color: colors.oauthTip,
                },
                btnCancel: {
                    ...baseStyles.btnCancel,
                    backgroundColor: colors.oauthCancelBg,
                },
                btnCancelText: {
                    ...baseStyles.btnCancelText,
                    color: colors.oauthCancelText,
                },
                btnConfirm: {
                    ...baseStyles.btnConfirm,
                    backgroundColor: colors.oauthConfirmBg,
                },
                btnConfirmText: {
                    ...baseStyles.btnConfirmText,
                    color: colors.oauthConfirmText,
                },
                iconPlaceholder: {
                    ...baseStyles.iconPlaceholder,
                    backgroundColor: colors.iconPlaceholderBg,
                },
                privacyCard: {
                    ...baseStyles.privacyCard,
                    backgroundColor: colors.privacyCard,
                },
                privacyTitle: {
                    ...baseStyles.privacyTitle,
                    color: colors.privacyTitle,
                },
                privacyContent: {
                    ...baseStyles.privacyContent,
                    color: colors.privacyContent,
                },
                privacyBtnCancel: {
                    ...baseStyles.privacyBtnCancel,
                    backgroundColor: colors.privacyCancelBg,
                },
                privacyBtnCancelText: {
                    ...baseStyles.privacyBtnCancelText,
                    color: colors.privacyCancelText,
                },
                privacyBtnConfirm: {
                    ...baseStyles.privacyBtnConfirm,
                    backgroundColor: colors.privacyConfirmBg,
                },
                privacyBtnConfirmText: {
                    ...baseStyles.privacyBtnConfirmText,
                    color: colors.privacyConfirmText,
                },
            }),
        [colors],
    )

    const privacyAgreement = appInfo?.extraInfo?.privacyAgreement
    const privacyContent =
        privacyAgreement?.enabled && privacyAgreement.content ? privacyAgreement.content : ''
    const privacyTitle = privacyAgreement?.title?.trim() || t('web_game_privacy_title')
    const isPrivacyMode = mode === 'privacy'

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
            <View style={[themedStyles.overlay, isPrivacyMode && baseStyles.privacyOverlay]}>
                <View style={[themedStyles.card, isPrivacyMode && themedStyles.privacyCard]}>
                    {isPrivacyMode ? (
                        <>
                            <Text style={themedStyles.privacyTitle}>{privacyTitle}</Text>
                            <ScrollView
                                style={baseStyles.privacyScroll}
                                contentContainerStyle={baseStyles.privacyScrollContent}
                                showsVerticalScrollIndicator
                            >
                                <Text
                                    style={themedStyles.privacyContent}
                                    className="leading-normal"
                                >
                                    {privacyContent}
                                </Text>
                            </ScrollView>

                            <View style={baseStyles.privacyActions}>
                                <Pressable
                                    style={themedStyles.privacyBtnCancel}
                                    onPress={onCancel}
                                    disabled={loading}
                                >
                                    <Text style={themedStyles.privacyBtnCancelText}>
                                        {t('colisting_general_btn_cancel')}
                                    </Text>
                                </Pressable>

                                <Pressable
                                    style={[
                                        themedStyles.privacyBtnConfirm,
                                        loading && baseStyles.btnDisabled,
                                    ]}
                                    onPress={onConfirm}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color={colors.loader} size="small" />
                                    ) : (
                                        <Text style={themedStyles.privacyBtnConfirmText}>
                                            {t('web_game_privacy_confirm')}
                                        </Text>
                                    )}
                                </Pressable>
                            </View>
                        </>
                    ) : (
                        <>
                            <View style={baseStyles.header}>
                                {appInfo?.iconUrl ? (
                                    <Image
                                        source={{ uri: appInfo.iconUrl }}
                                        style={baseStyles.icon}
                                    />
                                ) : (
                                    <View style={themedStyles.iconPlaceholder}>
                                        <Text style={baseStyles.iconPlaceholderText}>
                                            {appInfo?.name?.charAt(0) ?? '?'}
                                        </Text>
                                    </View>
                                )}
                                <Text style={themedStyles.appName}>
                                    {appInfo?.name ?? appInfo?.appId ?? '...'}
                                </Text>
                            </View>

                            <Text style={themedStyles.subtitle}>
                                {t('web_game_oauth_subtitle')}
                            </Text>
                            {appInfo?.permissions && appInfo.permissions.length > 0 ? (
                                appInfo.permissions.map((perm, idx) => (
                                    <View key={idx} style={baseStyles.permRow}>
                                        <Text style={themedStyles.bullet}>•</Text>
                                        <Text style={themedStyles.permText}>{perm}</Text>
                                    </View>
                                ))
                            ) : (
                                <View style={baseStyles.permRow}>
                                    <Text style={themedStyles.bullet}>•</Text>
                                    <Text style={themedStyles.permText}>
                                        {t('web_game_oauth_perm_default')}
                                    </Text>
                                </View>
                            )}

                            {appInfo?.description ? (
                                <Text style={themedStyles.description}>{appInfo.description}</Text>
                            ) : null}

                            <Text style={themedStyles.tip}>{t('web_game_oauth_tip')}</Text>

                            <View style={baseStyles.actions}>
                                <TouchableOpacity
                                    style={[baseStyles.btn, themedStyles.btnCancel]}
                                    onPress={onCancel}
                                    disabled={loading}
                                >
                                    <Text style={themedStyles.btnCancelText}>
                                        {t('colisting_general_btn_cancel')}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        baseStyles.btn,
                                        themedStyles.btnConfirm,
                                        loading && baseStyles.btnDisabled,
                                    ]}
                                    onPress={onConfirm}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <ActivityIndicator color={colors.loader} size="small" />
                                    ) : (
                                        <Text style={themedStyles.btnConfirmText}>
                                            {t('web_game_oauth_confirm')}
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    )
}

const baseStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    privacyOverlay: {
        paddingHorizontal: proportionalScale(40),
    },
    card: {
        width: '85%',
        borderRadius: proportionalScale(16),
        padding: proportionalScale(24),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    header: {
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(16),
    },
    icon: {
        width: proportionalScale(64),
        height: proportionalScale(64),
        borderRadius: proportionalScale(14),
        marginBottom: proportionalVerticalScale(10),
    },
    iconPlaceholder: {
        width: proportionalScale(64),
        height: proportionalScale(64),
        borderRadius: proportionalScale(14),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(10),
    },
    iconPlaceholderText: {
        fontSize: proportionalFontScale(28),
        fontWeight: 'bold',
        color: '#fff',
    },
    appName: {
        fontSize: proportionalFontScale(18),
        fontWeight: '700',
    },
    subtitle: {
        fontSize: proportionalFontScale(14),
        marginBottom: proportionalVerticalScale(10),
    },
    permRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: proportionalVerticalScale(6),
    },
    bullet: {
        fontSize: proportionalFontScale(14),
        marginRight: proportionalScale(6),
        lineHeight: proportionalVerticalScale(20),
    },
    permText: {
        fontSize: proportionalFontScale(14),
        flex: 1,
        lineHeight: proportionalVerticalScale(20),
    },
    description: {
        fontSize: proportionalFontScale(13),
        marginTop: proportionalVerticalScale(8),
        lineHeight: proportionalVerticalScale(18),
    },
    tip: {
        fontSize: proportionalFontScale(12),
        marginTop: proportionalVerticalScale(12),
        marginBottom: proportionalVerticalScale(20),
        lineHeight: proportionalVerticalScale(17),
    },
    privacyCard: {
        width: '100%',
        height: proportionalVerticalScale(332),
        borderRadius: proportionalScale(16),
        paddingHorizontal: proportionalScale(20),
        paddingTop: proportionalVerticalScale(24),
        paddingBottom: proportionalVerticalScale(20),
        shadowOpacity: 0,
        elevation: 0,
    },
    privacyTitle: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(16),
    },
    privacyScroll: {
        flex: 1,
        marginBottom: proportionalVerticalScale(20),
    },
    privacyScrollContent: {
        paddingBottom: proportionalVerticalScale(4),
    },
    privacyContent: {
        fontSize: proportionalFontScale(14),
    },
    privacyActions: {
        flexDirection: 'row',
        gap: proportionalScale(12),
    },
    privacyBtnCancel: {
        flex: 1,
        height: proportionalVerticalScale(39),
        borderRadius: proportionalScale(8),
        justifyContent: 'center',
        alignItems: 'center',
    },
    privacyBtnCancelText: {
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    privacyBtnConfirm: {
        flex: 1,
        height: proportionalVerticalScale(39),
        borderRadius: proportionalScale(8),
        justifyContent: 'center',
        alignItems: 'center',
    },
    privacyBtnConfirmText: {
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    actions: {
        flexDirection: 'row',
        gap: proportionalScale(12),
    },
    btn: {
        flex: 1,
        height: proportionalVerticalScale(46),
        borderRadius: proportionalScale(10),
        justifyContent: 'center',
        alignItems: 'center',
    },
    btnCancel: {},
    btnCancelText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '600',
    },
    btnConfirm: {},
    btnConfirmText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '600',
    },
    btnDisabled: {
        opacity: 0.6,
    },
})
