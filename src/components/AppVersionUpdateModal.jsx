import { Pressable, StyleSheet, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import * as Linking from 'expo-linking'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import UpdateVersionDarkIcon from '@/assets/icon/update-version/UpdateVersionDarkIcon'
import UpdateVersionLightIcon from '@/assets/icon/update-version/UpdateVersionLightIcon'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    content: {
        width: proportionalScale(320),
        maxWidth: '92%',
        borderRadius: proportionalScale(20),
        paddingTop: proportionalVerticalScale(24),
        paddingHorizontal: proportionalScale(20),
        paddingBottom: proportionalVerticalScale(20),
    },
    iconWrap: {
        alignItems: 'center',
        marginBottom: proportionalVerticalScale(20),
    },
    title: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(26),
        marginBottom: proportionalVerticalScale(8),
    },
    version: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        marginBottom: proportionalVerticalScale(22),
    },
    sectionTitle: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        marginBottom: proportionalVerticalScale(8),
    },
    updateText: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    updateContentText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    body: {
        marginTop: 0,
        marginBottom: proportionalVerticalScale(24),
        maxHeight: proportionalVerticalScale(360),
    },
    footer: {
        flexDirection: 'column',
        gap: proportionalVerticalScale(10),
    },
    button: {
        width: '100%',
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(999),
    },
    forceButton: {
        width: '100%',
        height: proportionalVerticalScale(44),
        borderRadius: proportionalScale(999),
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
    },
    forceButtonPressed: {
        backgroundColor: '#B9F736',
        borderRadius: proportionalScale(999),
        width: '46%',
        height: '100%',
    },
})

const getLocalizedUpdateContent = (updateContent, language) => {
    if (typeof updateContent === 'string') return updateContent

    const normalizedLanguage = String(language || '')
        .replace('_', '-')
        .toLowerCase()
    const languageKey = normalizedLanguage.split('-')[0]

    return (
        updateContent?.[normalizedLanguage] ||
        updateContent?.[languageKey] ||
        updateContent?.zh ||
        updateContent?.en ||
        ''
    )
}

const AppVersionUpdateModal = ({ visible, versionInfo, onClose }) => {
    const { theme } = useSelector((state) => state.user)
    const { t, i18n } = useTranslation()
    const isForceUpgrade = !!versionInfo?.forceUpgrade
    const IconComponent = theme === 'light' ? UpdateVersionLightIcon : UpdateVersionDarkIcon
    const updateContent =
        getLocalizedUpdateContent(versionInfo?.updateContent, i18n.language) ||
        t('app_version_update_content_empty')

    const handleUpgrade = async () => {
        if (!versionInfo?.downloadUrl) return
        await Linking.openURL(versionInfo.downloadUrl)
    }

    const handleClose = () => {
        if (isForceUpgrade) return
        onClose?.()
    }

    return (
        <Modal
            isOpen={visible}
            onClose={handleClose}
            closeOnOverlayClick={!isForceUpgrade}
            isKeyboardDismissable={!isForceUpgrade}
        >
            <ModalBackdrop />
            <ModalContent className="bg-[--modal-bg-color] pt-0" style={styles.content}>
                <ModalBody
                    style={styles.body}
                    contentContainerStyle={{ flexGrow: 0 }}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.iconWrap}>
                        <IconComponent />
                    </View>
                    <AppText className="text-[--color-text]" style={styles.title} fontFamily="bold">
                        {isForceUpgrade
                            ? t('app_version_force_update_title')
                            : t('app_version_update_title')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.version}
                        useFontForAllLanguages
                    >
                        V{versionInfo?.latestVersion || ''}
                    </AppText>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sectionTitle}
                        fontFamily="medium"
                    >
                        {t('app_version_update_content_title')}
                    </AppText>
                    <AppText className="text-[--color-text-weak]" style={styles.updateContentText}>
                        {updateContent}
                    </AppText>
                </ModalBody>
                <ModalFooter style={styles.footer}>
                    {isForceUpgrade ? (
                        <Pressable
                            style={styles.forceButton}
                            className="flex-row justify-start"
                            onPress={handleUpgrade}
                        >
                            <View style={styles.forceButtonPressed} />
                            <View className="absolute flex-row items-center justify-center w-full ">
                                <AppText
                                    className="text-black"
                                    style={styles.updateText}
                                    fontFamily="medium"
                                >
                                    {t('app_version_upgrade_now')}
                                </AppText>
                            </View>
                        </Pressable>
                    ) : (
                        <>
                            <AppButton
                                type="green"
                                className="rounded-full"
                                style={styles.button}
                                textStyle={styles.updateText}
                                onPress={handleUpgrade}
                            >
                                {t('app_version_upgrade_now')}
                            </AppButton>
                            <AppButton
                                type="gray"
                                className="mt-3 rounded-full"
                                style={styles.button}
                                textStyle={styles.updateText}
                                onPress={handleClose}
                            >
                                {t('app_version_skip_upgrade')}
                            </AppButton>
                        </>
                    )}
                </ModalFooter>
            </ModalContent>
        </Modal>
    )
}

export default AppVersionUpdateModal
