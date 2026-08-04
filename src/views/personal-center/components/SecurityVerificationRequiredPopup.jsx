import React, { forwardRef, useCallback, useImperativeHandle, useRef } from 'react'
import { Pressable, View, StyleSheet } from 'react-native'
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { EmailIcon, GoogleAuthenticatorIcon } from '@/assets/icon'
import translations from '@/views/login/components/code-info'
import { jsTheme } from '@/theme/jstheme'
import { scale } from '@/utils/size-matters'

const SecurityVerificationRequiredPopup = forwardRef(
    ({ twoFaEnabled, onSetupAuthenticator }, ref) => {
        const { t, i18n } = useTranslation()
        const tLocal = translations[i18n.language] || translations.en
        const insets = useSafeAreaInsets()
        const theme = useSelector((state) => state.user.theme)
        const themeColors = jsTheme[theme]

        const bottomSheetRef = useRef(null)

        useImperativeHandle(ref, () => ({
            open: () => bottomSheetRef.current?.present(),
            close: () => bottomSheetRef.current?.dismiss(),
        }))

        const renderBackdrop = useCallback(
            (backdropProps) => (
                <BottomSheetBackdrop
                    {...backdropProps}
                    style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
                    disappearsOnIndex={-1}
                    appearsOnIndex={0}
                    pressBehavior="close"
                    opacity={theme === 'dark' ? 1 : 0.3}
                />
            ),
            [theme],
        )

        return (
            <BottomSheetModal
                ref={bottomSheetRef}
                enablePanDownToClose
                enableContentPanningGesture
                enableDynamicSizing
                handleIndicatorStyle={{
                    backgroundColor: jsTheme[theme].colorTextDisabled,
                }}
                backgroundStyle={{
                    backgroundColor: themeColors.colorBackgroundPrimary50,
                    borderRadius: scale(25),
                }}
                backdropComponent={renderBackdrop}
            >
                <BottomSheetView
                    style={[styles.sheetContent, { paddingBottom: insets.bottom + scale(24) }]}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_security_verification_title')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.securityVerificationDesc}
                    >
                        {t('personal_center_security_verification_desc')}
                    </AppText>
                    <Pressable
                        className="flex-row items-center justify-between border border-[--color-border-line]"
                        style={styles.securityMethodRow}
                        onPress={onSetupAuthenticator}
                    >
                        <View className="flex-row items-center">
                            <GoogleAuthenticatorIcon size={24} />
                            <AppText
                                className="text-[--color-text]"
                                style={styles.securityMethodLabel}
                                fontFamily="medium"
                            >
                                {tLocal.stonks_authenticator_app}
                            </AppText>
                        </View>
                        <View
                            className={
                                twoFaEnabled
                                    ? 'bg-[--color-bg-green-t12]'
                                    : 'bg-[--color-bg-orange-t12]'
                            }
                            style={styles.securityMethodBadge}
                        >
                            <AppText
                                className={
                                    twoFaEnabled
                                        ? 'text-[--color-text-success]'
                                        : 'text-[--color-text-warning]'
                                }
                                style={styles.securityMethodBadgeText}
                                fontFamily="medium"
                            >
                                {twoFaEnabled ? t('status_bound') : tLocal.security_unbound}
                            </AppText>
                        </View>
                    </Pressable>
                    <View
                        className="flex-row items-center justify-between border border-[--color-border-line]"
                        style={[styles.securityMethodRow, styles.secondRow]}
                    >
                        <View className="flex-row items-center">
                            <View
                                className="bg-[--color-background-primary300] items-center justify-center"
                                style={styles.emailIconWrap}
                            >
                                <EmailIcon size={14} />
                            </View>
                            <AppText
                                className="text-[--color-text]"
                                style={styles.securityMethodLabel}
                                fontFamily="medium"
                            >
                                {t('security_email_verification')}
                            </AppText>
                        </View>
                        <View
                            className="bg-[--color-bg-green-t12]"
                            style={styles.securityMethodBadge}
                        >
                            <AppText
                                className="text-[--color-text-success]"
                                style={styles.securityMethodBadgeText}
                                fontFamily="medium"
                            >
                                {t('status_bound')}
                            </AppText>
                        </View>
                    </View>
                </BottomSheetView>
            </BottomSheetModal>
        )
    },
)

const styles = StyleSheet.create({
    sheetContent: {
        paddingTop: scale(16),
        paddingHorizontal: scale(24),
    },
    sheetTitle: {
        fontSize: scale(16),
        marginBottom: scale(12),
    },
    securityVerificationDesc: {
        fontSize: scale(14),
        marginBottom: scale(22),
    },
    securityMethodRow: {
        height: scale(60),
        borderRadius: scale(12),
        paddingHorizontal: scale(14),
    },
    secondRow: {
        marginTop: scale(20),
    },
    securityMethodLabel: {
        marginLeft: scale(8),
        fontSize: scale(15),
    },
    emailIconWrap: {
        width: scale(24),
        height: scale(24),
        borderRadius: scale(12),
    },
    securityMethodBadge: {
        borderRadius: scale(4),
        paddingHorizontal: scale(6),
        paddingVertical: scale(2),
    },
    securityMethodBadgeText: {
        fontSize: scale(12),
    },
})

export default SecurityVerificationRequiredPopup
