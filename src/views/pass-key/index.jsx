import React, { useRef } from 'react'
import { View, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import { AccessKeyIcon, BiometricIcon, UmbrellaIcon, MultiDeviceIcon } from '@/assets/icon'
import DisclaimerPopup from './components/DisclaimerPopup'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    page: { flex: 1 },
    content: {
        flex: 1,
        paddingTop: proportionalVerticalScale(24),
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(24),
    },
    heroIconWrap: {
        width: proportionalScale(86),
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(12),
    },
    heroTitle: {
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalFontScale(36),
        fontWeight: '600',
        textAlign: 'center',
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(24),
        paddingHorizontal: proportionalScale(24),
    },
    featureIconWrap: {
        width: proportionalScale(32),
        marginRight: proportionalScale(16),
    },
    featureTextWrap: {
        flex: 1,
    },
    featureTitle: {
        fontSize: proportionalFontScale(15),
        fontWeight: '600',
        lineHeight: proportionalFontScale(22),
        marginBottom: proportionalVerticalScale(4),
    },
    featureDesc: {
        fontSize: proportionalFontScale(13),
        lineHeight: proportionalFontScale(20),
    },
    bottomButtons: {
        paddingHorizontal: proportionalScale(16),
        paddingBottom: proportionalVerticalScale(10),
    },
    buttonHeight: {
        height: proportionalVerticalScale(44),
    },
    buttonText: {
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    secondButton: {
        marginTop: proportionalVerticalScale(16),
    },
})

export default function PassKey() {
    const insets = useSafeAreaInsets()
    const { t } = useTranslation()
    const disclaimerPopupRef = useRef(null)

    const FEATURES = [
        {
            icon: <BiometricIcon />,
            title: t('passkey_feature_1_title'),
            desc: t('passkey_feature_1_desc'),
        },
        {
            icon: <UmbrellaIcon />,
            title: t('passkey_feature_2_title'),
            desc: t('passkey_feature_2_desc'),
        },
        {
            icon: <MultiDeviceIcon />,
            title: t('passkey_feature_3_title'),
            desc: t('passkey_feature_3_desc'),
        },
    ]

    return (
        <>
            <View
                className="bg-[--bg-color]"
                style={[styles.page, { paddingBottom: insets.bottom }]}
            >
                <View style={styles.content}>
                    <View style={[styles.heroSection]}>
                        <View style={styles.heroIconWrap}>
                            <AccessKeyIcon />
                        </View>
                        <AppText className="text-[--color-text]" style={styles.heroTitle}>
                            {t('passkey_hero_title')}
                        </AppText>
                    </View>

                    {FEATURES.map(({ icon, title, desc }) => (
                        <View key={title} style={styles.featureRow}>
                            <View style={styles.featureIconWrap}>{icon}</View>
                            <View style={styles.featureTextWrap}>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.featureTitle}
                                    fontFamily="medium"
                                >
                                    {title}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={styles.featureDesc}
                                    fontFamily="regular"
                                >
                                    {desc}
                                </AppText>
                            </View>
                        </View>
                    ))}
                </View>

                <View style={styles.bottomButtons}>
                    <AppButton
                        type="green"
                        className="rounded-full"
                        style={styles.buttonHeight}
                        textStyle={styles.buttonText}
                        textClassName="font-medium"
                        onPress={() => disclaimerPopupRef.current?.present()}
                    >
                        {t('passkey_add_button')}
                    </AppButton>
                    <AppButton
                        type="gray"
                        className="rounded-full"
                        style={[styles.buttonHeight, styles.secondButton]}
                        textStyle={styles.buttonText}
                        textClassName="font-medium"
                        onPress={() => {}}
                    >
                        {t('passkey_learn_more_button')}
                    </AppButton>
                </View>
            </View>
            <DisclaimerPopup ref={disclaimerPopupRef} />
        </>
    )
}
