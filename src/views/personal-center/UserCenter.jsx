import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SceneMap } from 'react-native-tab-view'
import { HStack, VStack } from '@/components/ui'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import { useSumsubKyc } from '@/hooks/useSumsubKyc'
import BottomCard from '@/components/BottomCard'
import BackuconV2 from '@/assets/icon/BackuconV2'
import ModifyIcon from '@/assets/icon/ModifyIcon'
import avatarLight from '@/assets/images/homeImgs/avatar.png'
import avatarDark from '@/assets/images/homeImgs/avatar_dark.png'
import UserCenterTabs from '@/views/personal-center/components/UserCenterTabs'
import { obfuscateEmail } from '@/utils/utils'
import { truncateByChineseCharacterWidth } from '@/utils/marketRowSymbolDisplay'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import { updateUserProfile } from '@/api/user-profile'
import { clearServiceToken } from '@/utils/intercom'
import { clearSessionAndLogout } from '@/utils/logout'
import { setUserInfo } from '@/store/slices/userslices'
import { resetMarketUiState } from '@/store/slices/market-slice'
import { clearAllMarketData } from '@/store/slices/market-data-slice'
import translations from '@/views/login/components/code-info'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'

const styles = StyleSheet.create({
    page: {
        flex: 1,
    },
    header: {
        height: proportionalVerticalScale(56),
        paddingHorizontal: proportionalScale(16),
        alignItems: 'center',
        justifyContent: 'center',
    },
    backButton: {
        position: 'absolute',
        left: proportionalScale(16),
        top: proportionalVerticalScale(14),
    },
    title: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    profileHeader: {
        alignItems: 'center',
        marginTop: proportionalVerticalScale(24),
    },
    avatarWrap: {
        width: proportionalScale(74),
        height: proportionalScale(74),
    },
    avatar: {
        width: '100%',
        height: '100%',
        borderRadius: proportionalScale(56),
    },
    editAvatar: {
        position: 'absolute',
        right: 0,
        bottom: proportionalScale(0),
        width: proportionalScale(26),
        height: proportionalScale(26),
        borderRadius: proportionalScale(14),
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    name: {
        marginTop: proportionalVerticalScale(18),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    email: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(12),
    },
    tabContent: {
        paddingHorizontal: proportionalScale(16),
    },
    row: {
        minHeight: proportionalVerticalScale(44),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: proportionalVerticalScale(8),
    },
    rowTitle: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        fontWeight: '500',
    },
    rowValue: {
        textAlign: 'right',
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    rowArrow: {
        marginLeft: proportionalScale(4),
    },
    dangerText: {
        color: '#F05A5A',
    },
    kycDot: {
        width: proportionalScale(8),
        height: proportionalScale(8),
        borderRadius: proportionalScale(4),
        backgroundColor: '#EB4D55',
        marginRight: proportionalScale(8),
    },
    sheetContent: {
        paddingTop: proportionalVerticalScale(4),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(18),
        fontWeight: '500',
        marginBottom: proportionalVerticalScale(28),
    },
    nicknameInput: {
        borderRadius: proportionalScale(10),
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalScale(16),
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    nicknameTip: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    confirmButton: {
        marginTop: proportionalVerticalScale(28),
    },
    logoutModalTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(26),
    },
    logoutModalText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    rowIcon: {
        marginLeft: proportionalScale(8),
    },
    authButton: {
        height: proportionalVerticalScale(44),
    },
    authButtonText: {
        fontSize: proportionalFontScale(14),
    },
    logoutModalContent: {
        width: proportionalScale(320),
        paddingTop: proportionalVerticalScale(32),
    },
})

const getDisplayName = (userInfo) =>
    userInfo?.preference?.nickname || obfuscateEmail(userInfo?.email || '') || '--'

const getAvatarSource = (userInfo, theme) => {
    const avatar = userInfo?.preference?.avatar
    if (avatar) return { uri: avatar }
    return theme === 'light' ? avatarLight : avatarDark
}

const Arrow = () => (
    <View>
        <Icon
            size={proportionalScale(20)}
            className="text-[--color-text-weak]"
            style={styles.rowIcon}
            icon="&#xe657;"
        />
    </View>
)

export default function UserCenter() {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { userInfo, theme, userType } = useSelector((state) => state.user)
    const tLocal = translations[i18n.language] || translations.en
    const nicknameSheetRef = useRef(null)
    const nicknameDraftRef = useRef(userInfo?.preference?.nickname || '')
    const uidCopyCooldownUntilRef = useRef(0)
    const [tabIndex, setTabIndex] = useState(0)
    const [nickname, setNickname] = useState(userInfo?.preference?.nickname || '')
    const [nicknameInputKey, setNicknameInputKey] = useState(0)
    const [savingNickname, setSavingNickname] = useState(false)
    const [logOutModal, setLogOutModal] = useState(false)
    const [changePwdNoticeOpen, setChangePwdNoticeOpen] = useState(false)
    const isKyc = userInfo?.kyc === true
    const refreshUserProfile = useRefreshUserProfile()
    const { ensureKycPassed } = useSumsubKyc({ levelName: 'id-only', type: 'userCenter' })

    const routes = useMemo(
        () => [
            { key: 'profile', title: t('personal_center_profile_tab') },
            { key: 'security', title: t('security_center_title') },
        ],
        [t],
    )

    const loadUserProfile = useCallback(async () => {
        try {
            await refreshUserProfile()
        } catch (error) {
            console.log('[UserCenter] refresh profile failed:', error?.message || error)
        }
    }, [refreshUserProfile])

    useEffect(() => {
        loadUserProfile()
    }, [loadUserProfile])

    const handleCopyUid = useCallback(() => {
        const now = Date.now()
        if (now < uidCopyCooldownUntilRef.current) return
        uidCopyCooldownUntilRef.current = now + 2000

        useCopyToClipboard(String(userInfo?.id || ''))
            .then(() => {
                toast.show({
                    message: t('personal_center_user_id_copied'),
                })
            })
            .catch(() => {
                toast.show({
                    message: t('commonall_resultpage_tag_failed'),
                    type: 'error',
                })
            })
    }, [t, toast, userInfo?.id])

    const handleCopyEmail = useCallback(() => {
        if (!userInfo?.email) return

        useCopyToClipboard(userInfo.email)
            .then(() => {
                toast.show({
                    message: t('personal_center_email_copied'),
                })
            })
            .catch(() => {
                toast.show({
                    message: t('commonall_resultpage_tag_failed'),
                    type: 'error',
                })
            })
    }, [t, toast, userInfo?.email])

    const openNicknameSheet = useCallback(() => {
        const currentNickname = userInfo?.preference?.nickname || ''
        nicknameDraftRef.current = currentNickname
        setNickname(currentNickname)
        setNicknameInputKey((key) => key + 1)
        nicknameSheetRef.current?.open()
    }, [userInfo?.preference?.nickname])
    const getKyc = useCallback(async () => {
        const kycPassed = await ensureKycPassed()
        console.log('[UserCenter] getKyc >', kycPassed)
        await loadUserProfile()
    }, [userInfo?.kyc])

    const saveNickname = useCallback(async () => {
        const nextNickname = nicknameDraftRef.current.trim()
        if (!nextNickname || savingNickname) return

        setSavingNickname(true)
        try {
            const result = await updateUserProfile({ nickname: nextNickname })
            console.log('[UserCenter] saveNickname >', result)
            if (result.extra.code == 0) {
                dispatch(
                    setUserInfo({
                        ...userInfo,
                        preference: {
                            ...(userInfo?.preference || {}),
                            nickname: nextNickname,
                        },
                    }),
                )

                toast.show({
                    message: t('commonall_resultpage_tag_success'),
                    type: 'success',
                })
            } else {
                toast.show({
                    message: result.extra.msg || t('commonall_resultpage_tag_failed'),
                    type: 'error',
                })
            }
        } catch (error) {
            toast.show({
                message: t('commonall_resultpage_tag_failed'),
                type: 'error',
            })
        } finally {
            setSavingNickname(false)
            nicknameSheetRef.current?.close()
        }
    }, [dispatch, savingNickname, t, toast, userInfo])

    const handleChangeLoginPassword = useCallback(() => {
        setChangePwdNoticeOpen(true)
    }, [])

    const handleConfirmChangeLoginPassword = useCallback(() => {
        setChangePwdNoticeOpen(false)
        navigation.push('VerificationCode', { type: 'change' })
    }, [navigation])

    const googleverificationHandler = useCallback(() => {
        if (userInfo?.two_fa_enabled) {
            navigation.push('UnbindGoogleVerification')
        } else {
            navigation.push('GoogleVerification')
        }
    }, [navigation, userInfo?.two_fa_enabled])

    const logOut = useCallback(async () => {
        setLogOutModal(false)
        await clearServiceToken()
        dispatch(resetMarketUiState())
        dispatch(clearAllMarketData())
        await clearSessionAndLogout()
        navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
        })
    }, [dispatch, navigation])

    const renderRow = useCallback(({ title, value, onPress, danger, right }) => {
        const content = (
            <HStack style={styles.row}>
                <AppText
                    className={danger ? '' : 'text-[--color-text]'}
                    style={[styles.rowTitle, danger && styles.dangerText]}
                    fontFamily="semibold"
                >
                    {title}
                </AppText>
                <HStack className="items-center justify-end flex-1">
                    {right || (
                        <AppText
                            className="text-[--color-text-weak]"
                            style={styles.rowValue}
                            numberOfLines={1}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {value}
                        </AppText>
                    )}
                    <Arrow />
                </HStack>
            </HStack>
        )

        if (!onPress) return content

        return <Pressable onPress={onPress}>{content}</Pressable>
    }, [])

    const ProfileScene = useCallback(
        () => (
            <VStack style={styles.tabContent}>
                {renderRow({
                    title: t('personal_center_user_id'),
                    value: userInfo?.id || '--',
                    onPress: handleCopyUid,
                })}
                {renderRow({
                    title: t('personal_center_display_name'),
                    value: truncateByChineseCharacterWidth(getDisplayName(userInfo)),
                    onPress: openNicknameSheet,
                })}
                {/* {renderRow({
                    title: t('stonks_identity_verification'),
                    value: isKyc ? t('verified') : t('unverified'),
                    onPress: getKyc,
                    right: (
                        <HStack className="items-center">
                            {!isKyc && <View style={styles.kycDot} />}
                            <AppText
                                className="text-[--color-text-weak]"
                                style={styles.rowValue}
                                fontFamily="regular"
                            >
                                {isKyc ? t('verified') : t('unverified')}
                            </AppText>
                        </HStack>
                    ),
                })} */}
                {renderRow({
                    title: t('logout'),
                    danger: true,
                    onPress: () => setLogOutModal(true),
                    right: <View />,
                })}
            </VStack>
        ),
        [handleCopyUid, isKyc, openNicknameSheet, renderRow, t, userInfo],
    )

    const SecurityScene = useCallback(
        () => (
            <VStack style={styles.tabContent}>
                {renderRow({
                    title: t('commonall_enterfield_title_email'),
                    value: obfuscateEmail(userInfo?.email || '--'),
                    onPress: handleCopyEmail,
                })}
                {renderRow({
                    title: tLocal.security_login_password,
                    value: t('commonall_action_modify'),
                    onPress: handleChangeLoginPassword,
                })}
                {renderRow({
                    title: tLocal.stonks_authenticator_app,
                    value: userInfo?.two_fa_enabled ? t('status_bound') : tLocal.security_unbound,
                    onPress: googleverificationHandler,
                })}
            </VStack>
        ),
        [
            googleverificationHandler,
            handleChangeLoginPassword,
            handleCopyEmail,
            renderRow,
            t,
            tLocal.security_login_password,
            tLocal.security_unbound,
            tLocal.stonks_authenticator_app,
            userInfo?.email,
            userInfo?.two_fa_enabled,
        ],
    )

    const renderScene = useMemo(
        () =>
            SceneMap({
                profile: ProfileScene,
                security: SecurityScene,
            }),
        [ProfileScene, SecurityScene],
    )

    return (
        <View
            className="bg-[--bg-color]"
            style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        >
            <View style={styles.header}>
                <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
                    <BackuconV2 size={proportionalScale(26)} />
                </Pressable>
                <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                    {t('personal_center_user_center_title')}
                </AppText>
            </View>

            <View style={styles.profileHeader}>
                <Pressable
                    style={styles.avatarWrap}
                    onPress={() => navigation.navigate('EditAvatar')}
                >
                    <Image
                        key={`${userInfo?.preference?.avatar}-${String(userInfo?.preference?.ut)}`}
                        source={getAvatarSource(userInfo, theme)}
                        style={styles.avatar}
                        cachePolicy="none"
                    />
                    <View
                        style={styles.editAvatar}
                        className="bg-[--bg-color] border border-[--color-border-icon]"
                    >
                        <ModifyIcon size={proportionalScale(20)} />
                    </View>
                </Pressable>
                <AppText
                    className="text-[--color-text]"
                    style={styles.name}
                    fontFamily="medium"
                    numberOfLines={1}
                    useFontForAllLanguages
                >
                    {getDisplayName(userInfo)}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.email}
                    fontFamily="regular"
                    numberOfLines={1}
                    useFontForAllLanguages
                >
                    {obfuscateEmail(userInfo?.email || '')}
                </AppText>
            </View>

            <UserCenterTabs
                index={tabIndex}
                routes={routes}
                onIndexChange={setTabIndex}
                renderScene={renderScene}
            />

            <BottomCard ref={nicknameSheetRef}>
                <View style={styles.sheetContent}>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.sheetTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_edit_nickname')}
                    </AppText>
                    <TextInput
                        key={nicknameInputKey}
                        defaultValue={nickname}
                        onChangeText={(text) => {
                            nicknameDraftRef.current = text
                        }}
                        placeholder={t('personal_center_nickname_placeholder')}
                        placeholderTextColor="#999"
                        style={[
                            styles.nicknameInput,
                            {
                                backgroundColor:
                                    theme === 'dark'
                                        ? 'rgba(255,255,255,0.08)'
                                        : 'rgba(248,248,248,1)',
                                color: theme === 'dark' ? '#fff' : '#000',
                            },
                        ]}
                    />
                    <AppText
                        className="text-[--color-text-weak]"
                        style={styles.nicknameTip}
                        fontFamily="regular"
                    >
                        {t('personal_center_nickname_tip')}
                    </AppText>

                    <AppButton
                        className="flex-1 mt-5 rounded-full"
                        style={styles.authButton}
                        textStyle={styles.authButtonText}
                        textClassName="font-medium"
                        onPress={saveNickname}
                        disabled={savingNickname}
                        type="contrast"
                    >
                        {t('ok_component_okline_common_confirm')}
                    </AppButton>
                </View>
            </BottomCard>

            <Modal isOpen={logOutModal} onClose={() => setLogOutModal(false)}>
                <ModalBackdrop />
                <ModalContent style={styles.logoutModalContent}>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-medium text-center"
                        style={styles.logoutModalTitle}
                    >
                        {t('log_out')}
                    </AppText>
                    <ModalBody className="px-6 pt-2">
                        <AppText
                            className="text-[--color-text] text-center"
                            style={styles.logoutModalText}
                        >
                            {t('log_out_tip')}
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-center h-16 border-t border-[--color-border-line]">
                        <Pressable
                            className="items-center justify-center flex-1"
                            onPress={() => setLogOutModal(false)}
                        >
                            <AppText
                                className="text-[--color-text] text-[16px]"
                                fontFamily="medium"
                            >
                                {t('colisting_general_btn_cancel')}
                            </AppText>
                        </Pressable>
                        <View className="border-r border-[--color-border-line] h-full" />
                        <Pressable className="items-center justify-center flex-1" onPress={logOut}>
                            <AppText
                                className="text-[--color-text-error] text-[16px]"
                                fontFamily="medium"
                            >
                                {t('log_out_confirm')}
                            </AppText>
                        </Pressable>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            <Modal isOpen={changePwdNoticeOpen} onClose={() => setChangePwdNoticeOpen(false)}>
                <ModalBackdrop />
                <ModalContent style={styles.logoutModalContent}>
                    <ModalBody className="px-6 mb-5">
                        <AppText
                            className="text-[--color-text] text-center text-[16px] font-medium"
                            fontFamily="medium"
                        >
                            {tLocal.security_change_login_pwd_notice}
                        </AppText>
                        <AppText
                            className="text-[--color-text] mt-4 text-[14px]"
                            fontFamily="regular"
                        >
                            {tLocal.security_change_login_pwd_tip}
                        </AppText>
                    </ModalBody>
                    <ModalFooter className="flex-row items-center justify-center h-14 border-t border-[--color-border-line]">
                        <Pressable
                            className="items-center justify-center w-full h-12 rounded-lg"
                            onPress={handleConfirmChangeLoginPassword}
                        >
                            <AppText className="text-[--color-text] text-[16px]">
                                {tLocal.google_i_know}
                            </AppText>
                        </Pressable>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </View>
    )
}
