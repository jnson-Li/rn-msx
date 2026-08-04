import React, { forwardRef, useCallback, useState } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet'
import { useNavigation } from '@react-navigation/core'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import { Checkbox, CheckboxIcon, CheckboxIndicator } from '@/components/ui/checkbox'
import { CheckIcon } from '@/components/ui/icon'
import { jsTheme } from '@/theme/jstheme'
import { scale } from '@/utils/size-matters'

type DisclaimerPopupProps = {
    onConfirm?: () => void
}

const DisclaimerPopup = forwardRef<any, DisclaimerPopupProps>(({}, ref) => {
    const { t } = useTranslation()
    const navigation = useNavigation<any>()
    const insets = useSafeAreaInsets()
    const theme = useSelector((state: { user: { theme: 'light' | 'dark' } }) => state.user.theme)
    const themeColors = jsTheme[theme]
    const [agreed, setAgreed] = useState(false)

    const BODY_PARAGRAPHS = [
        t('passkey_disclaimer_paragraph_1'),
        t('passkey_disclaimer_paragraph_2'),
        t('passkey_disclaimer_paragraph_3'),
        t('passkey_disclaimer_paragraph_4'),
    ]

    const handleSheetAnimate = useCallback((fromIndex: number, toIndex: number) => {
        if (fromIndex === -1 && toIndex >= 0) {
            setAgreed(false)
        }
    }, [])

    const renderBackdrop = useCallback(
        (backdropProps: any) => (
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

    const handleConfirm = useCallback(() => {
        if (!agreed) return
        navigation.replace('PassKeySecurityVerification')
    }, [agreed, ref, navigation])

    return (
        <BottomSheetModal
            ref={ref}
            onAnimate={handleSheetAnimate}
            enablePanDownToClose
            enableContentPanningGesture
            enableDynamicSizing
            handleIndicatorStyle={{
                backgroundColor: jsTheme[theme].colorTextDisabled,
            }}
            backgroundStyle={{
                backgroundColor: themeColors.colorBackgroundWindow,
                borderRadius: scale(25),
            }}
            backdropComponent={renderBackdrop}
        >
            <BottomSheetScrollView
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: styles.scrollContent.paddingBottom + insets.bottom },
                ]}
            >
                <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                    {t('passkey_disclaimer_title')}
                </AppText>

                <AppText
                    className="text-[--color-text]"
                    style={styles.sectionTitle}
                    fontFamily="medium"
                >
                    {t('passkey_disclaimer_important_notice')}
                </AppText>

                {BODY_PARAGRAPHS.map((paragraph) => (
                    <AppText
                        key={paragraph}
                        className="text-[--color-text-subtle]"
                        style={styles.body}
                        fontFamily="regular"
                    >
                        {paragraph}
                    </AppText>
                ))}

                <View style={styles.agreeRow}>
                    <Checkbox
                        value="passkey-disclaimer-agree"
                        size="sm"
                        isChecked={agreed}
                        onChange={setAgreed}
                    >
                        <CheckboxIndicator
                            className={
                                agreed
                                    ? 'border-0 bg-[--color-text]'
                                    : 'border border-[--color-icon-subtle] bg-[--bg-color]'
                            }
                        >
                            <CheckboxIcon as={CheckIcon} className="text-[--bg-color]" />
                        </CheckboxIndicator>
                    </Checkbox>
                    <Pressable
                        style={styles.agreeTextWrap}
                        onPress={() => setAgreed((prev) => !prev)}
                        hitSlop={8}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.agreeText}
                            fontFamily="regular"
                        >
                            {t('passkey_disclaimer_agree_label')}
                        </AppText>
                    </Pressable>
                </View>

                <AppButton
                    type="primary"
                    className="rounded-full"
                    style={styles.confirmButton}
                    textStyle={styles.confirmButtonText}
                    textClassName="font-medium"
                    disabled={!agreed}
                    onPress={handleConfirm}
                >
                    {t('passkey_disclaimer_confirm')}
                </AppButton>
            </BottomSheetScrollView>
        </BottomSheetModal>
    )
})

const styles = StyleSheet.create({
    scrollContent: {
        paddingHorizontal: scale(24),
        paddingTop: scale(12),
        paddingBottom: scale(20),
    },
    title: {
        fontSize: scale(18),
        textAlign: 'center',
        marginBottom: scale(22),
    },
    sectionTitle: {
        fontSize: scale(16),
        marginBottom: scale(12),
    },
    body: {
        fontSize: scale(14),
        marginBottom: scale(12),
    },
    agreeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: scale(20),
    },
    agreeTextWrap: {
        flex: 1,
        marginLeft: scale(4),
    },
    agreeText: {
        fontSize: scale(12),
    },
    confirmButton: {
        height: scale(44),
    },
    confirmButtonText: {
        fontSize: scale(16),
        fontWeight: '500',
    },
})

export default DisclaimerPopup
