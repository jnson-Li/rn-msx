import { useState, useEffect, useCallback } from 'react'
import { HStack, VStack } from '@/components/ui'
import { Pressable, View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useFocusEffect } from '@react-navigation/native'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import { Image } from 'expo-image'
import iconbg from '../../../../assets/iconbg.png'
import TermService from '../../login/components/TermService'
import PrivacyProtection from '../../login/components/PrivacyProtection'
import pkg from '../../../../package.json'
import {
    getCurrentUpdateInfo,
    getLastAppliedUpdateInfo,
    formatUpdateDisplayLabel,
    shouldShowEasUpdateIndicator,
} from '@/utils/easUpdate'
import * as Linking from 'expo-linking'
import AppVersionUpdateModal from '@/components/AppVersionUpdateModal'
import { useToast } from '@/hooks/useToast.jsx'
import { APP_VERSION_CHECK_CACHE_KEY, hasNewAppVersion } from '@/utils/appVersion'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'

const styles = StyleSheet.create({
    headerSection: {
        paddingBottom: proportionalVerticalScale(40),
        marginBottom: proportionalVerticalScale(40),
    },
    logo: {
        width: proportionalScale(76),
        height: proportionalScale(76),
        borderRadius: proportionalScale(12),
        marginTop: proportionalVerticalScale(50),
    },
    appName: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        fontWeight: '500',
    },
    versionText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    updateMetaText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(18),
    },
    updateMetaFirstText: {
        marginTop: proportionalVerticalScale(8),
    },
    cardSection: {
        borderRadius: proportionalScale(16),
    },
    row: {
        minHeight: proportionalVerticalScale(56),
        paddingHorizontal: proportionalScale(16),
    },
    rowTitle: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        fontWeight: '500',
    },
    rowValue: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    rowIcon: {
        marginLeft: proportionalScale(8),
    },
    forceButtonPressed: {
        backgroundColor: '#55B813',
        borderRadius: 6,
        height: proportionalScale(6),
        width: proportionalScale(6),
        marginRight: proportionalScale(6),
    },
})

const About = () => {
    const { t } = useTranslation()
    const toast = useToast()

    const [confirmSendModule, setConfirmSendModule] = useState(false)
    const [PrivacyProtectionModule, setPrivacyProtectionModule] = useState(false)
    const [appVersionInfo, setAppVersionInfo] = useState(null)
    const [appVersionModalVisible, setAppVersionModalVisible] = useState(false)
    const hasNewVersion = hasNewAppVersion(appVersionInfo?.latestVersion, pkg.version)
    const [updateInfo, setUpdateInfo] = useState(() => ({
        current: getCurrentUpdateInfo(),
        lastApplied: null,
    }))

    useEffect(() => {
        if (!shouldShowEasUpdateIndicator) return

        let disposed = false

        const loadUpdateInfo = async () => {
            const lastApplied = await getLastAppliedUpdateInfo()

            if (disposed) return

            setUpdateInfo({
                current: getCurrentUpdateInfo(),
                lastApplied,
            })
        }

        loadUpdateInfo()

        return () => {
            disposed = true
        }
    }, [])

    useFocusEffect(
        useCallback(() => {
            let disposed = false

            const loadCachedAppVersion = async () => {
                try {
                    const cachedValue = await AsyncStorage.getItem(APP_VERSION_CHECK_CACHE_KEY)
                    const versionInfo = cachedValue ? JSON.parse(cachedValue) : null

                    if (disposed) return

                    setAppVersionInfo(versionInfo || null)
                } catch (error) {
                    console.log('[AboutAppVersionCache] failed:', error?.message || error)
                    if (!disposed) {
                        setAppVersionInfo(null)
                    }
                }
            }

            loadCachedAppVersion()

            return () => {
                disposed = true
            }
        }, []),
    )

    const goMSX = async () => {
        await Linking.openURL(`https://msx.com/`)
    }
    const confirmSendModuleClose = () => {
        setConfirmSendModule(false)
    }
    const PrivacyProtectionClose = () => {
        setPrivacyProtectionModule(false)
    }
    const handleCheckUpdates = () => {
        if (hasNewVersion) {
            setAppVersionModalVisible(true)
            return
        }

        toast?.show({
            message: t('app_version_already_latest'),
            type: 'success',
        })
    }

    return (
        <View className="flex-1  bg-[--bg-color]">
            <VStack
                className="items-center justify-center w-full border-b border-[--color-border-header]"
                style={styles.headerSection}
            >
                <Image source={iconbg} style={styles.logo} contentFit="contain" />
                <AppText
                    className="text-[--color-text]"
                    style={styles.appName}
                    fontFamily="medium"
                    useFontForAllLanguages
                >
                    MSX
                </AppText>
                <AppText
                    className="text-[--color-text]"
                    style={styles.versionText}
                    fontFamily="regular"
                    useFontForAllLanguages
                >
                    {t('about_version', { version: pkg.version })}
                </AppText>
                {shouldShowEasUpdateIndicator && (
                    <>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={[styles.updateMetaText, styles.updateMetaFirstText]}
                            fontFamily="regular"
                        >
                            {t('about_update', {
                                label: formatUpdateDisplayLabel(updateInfo.current),
                            })}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.updateMetaText}
                            fontFamily="regular"
                        >
                            {t('about_channel', {
                                channel: updateInfo.current.channel || 'default',
                            })}
                        </AppText>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={styles.updateMetaText}
                            fontFamily="regular"
                        >
                            {updateInfo.lastApplied?.applied
                                ? t('about_last_applied', {
                                      label: formatUpdateDisplayLabel(
                                          updateInfo.lastApplied.currentInfo,
                                      ),
                                  })
                                : t('about_last_applied_none')}
                        </AppText>
                    </>
                )}
            </VStack>
            <VStack style={styles.cardSection}>
                <Pressable onPress={handleCheckUpdates}>
                    <HStack className="items-center justify-between" style={styles.row}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.rowTitle}
                            fontFamily="medium"
                        >
                            {t('about_check_updates')}
                        </AppText>
                        <HStack className="items-center">
                            {hasNewVersion && <View style={styles.forceButtonPressed} />}
                            <AppText
                                className="text-[--color-text-primary]"
                                style={styles.rowValue}
                                useFontForAllLanguages
                                fontFamily="regular"
                            >
                                {hasNewVersion
                                    ? t('app_version_new_version_found')
                                    : `v${pkg.version}`}
                            </AppText>
                            <Icon
                                size={proportionalScale(20)}
                                className="text-[--color-text-weak]"
                                style={styles.rowIcon}
                                icon="&#xe657;"
                            />
                        </HStack>
                    </HStack>
                </Pressable>
                <HStack className="items-center justify-between" style={styles.row}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.rowTitle}
                        fontFamily="medium"
                    >
                        {t('about_email')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-primary]"
                        style={styles.rowValue}
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        info@msx.com
                    </AppText>
                </HStack>

                <Pressable
                    onPress={() => {
                        goMSX()
                    }}
                >
                    <HStack className="items-center justify-between" style={styles.row}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.rowTitle}
                            fontFamily="medium"
                        >
                            {t('about_official_website')}
                        </AppText>

                        <Icon
                            size={proportionalScale(20)}
                            className="text-[--color-text-weak]"
                            style={styles.rowIcon}
                            icon="&#xe657;"
                        />
                    </HStack>
                </Pressable>
                <Pressable onPress={() => setPrivacyProtectionModule(true)}>
                    <HStack className="items-center justify-between" style={styles.row}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.rowTitle}
                            fontFamily="medium"
                        >
                            {t('about_privacy_policy')}
                        </AppText>

                        <Icon
                            size={proportionalScale(20)}
                            className="text-[--color-text-weak]"
                            style={styles.rowIcon}
                            icon="&#xe657;"
                        />
                    </HStack>
                </Pressable>
                <Pressable onPress={() => setConfirmSendModule(true)}>
                    <HStack className="items-center justify-between" style={styles.row}>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.rowTitle}
                            fontFamily="medium"
                        >
                            {t('about_terms_of_service')}
                        </AppText>

                        <Icon
                            size={proportionalScale(20)}
                            className="text-[--color-text-weak]"
                            style={styles.rowIcon}
                            icon="&#xe657;"
                        />
                    </HStack>
                </Pressable>
            </VStack>

            <TermService
                confirmSendModule={confirmSendModule}
                confirmSendModuleClose={confirmSendModuleClose}
            />
            <PrivacyProtection
                PrivacyProtectionModule={PrivacyProtectionModule}
                PrivacyProtectionClose={PrivacyProtectionClose}
            />
            <AppVersionUpdateModal
                visible={appVersionModalVisible}
                versionInfo={appVersionInfo}
                onClose={() => setAppVersionModalVisible(false)}
            />
        </View>
    )
}
export default About
