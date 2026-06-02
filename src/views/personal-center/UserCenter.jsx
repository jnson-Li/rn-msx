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
import Button from '@/components/Button'
import BottomCard from '@/components/BottomCard'
import BackuconV2 from '@/assets/icon/BackuconV2'
import ModifyIcon from '@/assets/icon/ModifyIcon'
import avatarLight from '@/assets/images/homeImgs/avatar.png'
import avatarDark from '@/assets/images/homeImgs/avatar_dark.png'
import UserCenterTabs from '@/views/personal-center/components/UserCenterTabs'
import { obfuscateEmail } from '@/utils/utils'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { updateUserProfile } from '@/api/user-profile'
import { getUserProfile } from '@/api/auth'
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

const styles = StyleSheet.create({
    page: {
        flex: 1,
    },
    header: {
        height: proportionalVerticalScale(56),
        paddingHorizontal: proportionalScale(40),
        alignItems: 'center',
        justifyContent: 'center',
    },
    backButton: {
        position: 'absolute',
        left: proportionalScale(40),
        top: proportionalVerticalScale(14),
    },
    title: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalFontScale(30),
        fontWeight: '600',
    },
    profileHeader: {
        alignItems: 'center',
        marginTop: proportionalVerticalScale(24),
    },
    avatarWrap: {
        width: proportionalScale(112),
        height: proportionalScale(112),
    },
    avatar: {
        width: '100%',
        height: '100%',
        borderRadius: proportionalScale(56),
    },
    editAvatar: {
        position: 'absolute',
        right: 0,
        bottom: proportionalScale(8),
        width: proportionalScale(34),
        height: proportionalScale(34),
        borderRadius: proportionalScale(17),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
    name: {
        marginTop: proportionalVerticalScale(18),
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalFontScale(30),
        fontWeight: '600',
    },
    email: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    tabContent: {
        paddingHorizontal: proportionalScale(40),
    },
    row: {
        minHeight: proportionalVerticalScale(76),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    rowTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(26),
        fontWeight: '600',
    },
    rowValue: {
        flex: 1,
        marginLeft: proportionalScale(20),
        textAlign: 'right',
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(26),
    },
    rowArrow: {
        marginLeft: proportionalScale(8),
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
        paddingTop: proportionalVerticalScale(24),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(22),
        lineHeight: proportionalFontScale(30),
        fontWeight: '600',
        marginBottom: proportionalVerticalScale(28),
    },
    nicknameInput: {
        minHeight: proportionalVerticalScale(80),
        borderRadius: proportionalScale(16),
        paddingHorizontal: proportionalScale(24),
        fontSize: proportionalFontScale(18),
    },
    nicknameTip: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(28),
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
})

const getDisplayName = (userInfo) =>
    userInfo?.preference?.nickname || obfuscateEmail(userInfo?.email || '') || 'MSX'

const getAvatarSource = (userInfo, theme) => {
    const avatar = userInfo?.preference?.avatar
    if (avatar) return { uri: avatar }
    return theme === 'light' ? avatarLight : avatarDark
}

const Arrow = () => (
    <View style={[styles.rowArrow, { transform: [{ rotate: '180deg' }] }]}>
        <BackuconV2 size={proportionalScale(18)} fill="#A6A6A6" />
    </View>
)

export default function UserCenter() {
    const navigation = useNavigation()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { userInfo, theme } = useSelector((state) => state.user)
    const tLocal = translations[i18n.language] || translations.en
    const nicknameSheetRef = useRef(null)
    const uidCopyCooldownUntilRef = useRef(0)
    const [tabIndex, setTabIndex] = useState(0)
    const [nickname, setNickname] = useState(getDisplayName(userInfo))
    const [savingNickname, setSavingNickname] = useState(false)
    const [logOutModal, setLogOutModal] = useState(false)
    const [changePwdNoticeOpen, setChangePwdNoticeOpen] = useState(false)
    const isKyc = userInfo?.kyc === true

    const routes = useMemo(
        () => [
            { key: 'profile', title: '个人资料' },
            { key: 'security', title: '安全中心' },
        ],
        [],
    )

    const refreshUserProfile = useCallback(async () => {
        try {
            const res = await getUserProfile()
            if (res?.data) dispatch(setUserInfo(res.data))
        } catch (error) {
            console.log('[UserCenter] refresh profile failed:', error?.message || error)
        }
    }, [dispatch])

    useEffect(() => {
        refreshUserProfile()
    }, [refreshUserProfile])

    const handleCopyUid = useCallback(() => {
        const now = Date.now()
        if (now < uidCopyCooldownUntilRef.current) return
        uidCopyCooldownUntilRef.current = now + 2000

        useCopyToClipboard(String(userInfo?.id || ''))
            .then(() => {
                toast.show({
                    message: '用户 ID 已复制',
                    type: 'success',
                })
            })
            .catch(() => {
                toast.show({
                    message: t('commonall_resultpage_tag_failed'),
                    type: 'error',
                })
            })
    }, [t, toast, userInfo?.id])

    const openNicknameSheet = useCallback(() => {
        setNickname(getDisplayName(userInfo))
        nicknameSheetRef.current?.open()
    }, [userInfo])

    const saveNickname = useCallback(async () => {
        const nextNickname = nickname.trim()
        if (!nextNickname || savingNickname) return

        setSavingNickname(true)
        try {
            await updateUserProfile({ nickname: nextNickname })
            dispatch(
                setUserInfo({
                    ...userInfo,
                    preference: {
                        ...(userInfo?.preference || {}),
                        nickname: nextNickname,
                    },
                }),
            )
            nicknameSheetRef.current?.close()
            toast.show({
                message: t('commonall_resultpage_tag_success'),
                type: 'success',
            })
        } catch (error) {
            toast.show({
                message: t('commonall_resultpage_tag_failed'),
                type: 'error',
            })
        } finally {
            setSavingNickname(false)
        }
    }, [dispatch, nickname, savingNickname, t, toast, userInfo])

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
                <HStack className="items-center flex-1 justify-end">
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
                    title: '用户 ID',
                    value: userInfo?.id || '--',
                    onPress: handleCopyUid,
                })}
                {renderRow({
                    title: '展示名',
                    value: getDisplayName(userInfo),
                    onPress: openNicknameSheet,
                })}
                {renderRow({
                    title: '身份认证',
                    value: isKyc ? '已认证' : '未认证',
                    right: (
                        <HStack className="items-center">
                            {!isKyc && <View style={styles.kycDot} />}
                            <AppText
                                className="text-[--color-text-weak]"
                                style={styles.rowValue}
                                fontFamily="regular"
                            >
                                {isKyc ? '已认证' : '未认证'}
                            </AppText>
                        </HStack>
                    ),
                })}
                {renderRow({
                    title: '登出',
                    danger: true,
                    onPress: () => setLogOutModal(true),
                    right: <View />,
                })}
            </VStack>
        ),
        [handleCopyUid, isKyc, openNicknameSheet, renderRow, userInfo],
    )

    const SecurityScene = useCallback(
        () => (
            <VStack style={styles.tabContent}>
                {renderRow({
                    title: t('commonall_enterfield_title_email'),
                    value: userInfo?.email || '--',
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
            className="bg-[--color-bg]"
            style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        >
            <View style={styles.header}>
                <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
                    <BackuconV2 size={proportionalScale(26)} />
                </Pressable>
                <AppText className="text-[--color-text]" style={styles.title} fontFamily="semibold">
                    用户中心
                </AppText>
            </View>

            <View style={styles.profileHeader}>
                <Pressable
                    style={styles.avatarWrap}
                    onPress={() => navigation.navigate('EditAvatar')}
                >
                    <Image source={getAvatarSource(userInfo, theme)} style={styles.avatar} />
                    <View style={styles.editAvatar}>
                        <ModifyIcon size={proportionalScale(30)} />
                        <Icon
                            size={proportionalScale(16)}
                            className="text-black"
                            icon="&#xe657;"
                            style={{ position: 'absolute', transform: [{ rotate: '-45deg' }] }}
                        />
                    </View>
                </Pressable>
                <AppText
                    className="text-[--color-text]"
                    style={styles.name}
                    fontFamily="semibold"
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
                        fontFamily="semibold"
                    >
                        编辑昵称
                    </AppText>
                    <TextInput
                        value={nickname}
                        onChangeText={setNickname}
                        maxLength={20}
                        placeholder="请输入昵称"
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
                        *您的昵称将用于简介页面、跟单交易页面、交易机器人页面以及观点页面。
                        {'\n'}*不超过20字符。支持大小写字母、数字、符号以及多种语言。
                        {'\n'}*您一周只能修改一次昵称。
                    </AppText>
                    <Button
                        title="确定"
                        type="black"
                        isRounded
                        height={56}
                        style={styles.confirmButton}
                        onPress={saveNickname}
                        isDisabled={savingNickname}
                    />
                </View>
            </BottomCard>

            <Modal isOpen={logOutModal} onClose={() => setLogOutModal(false)}>
                <ModalBackdrop />
                <ModalContent>
                    <AppText
                        fontFamily="medium"
                        className="text-[--color-text] font-medium text-center"
                        style={styles.logoutModalTitle}
                    >
                        {t('log_out')}
                    </AppText>
                    <ModalBody className="p-6">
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
                            <AppText className="text-[--color-text]" fontFamily="medium">
                                {t('colisting_general_btn_cancel')}
                            </AppText>
                        </Pressable>
                        <View className="border-r border-[--color-border-line] h-full" />
                        <Pressable className="items-center justify-center flex-1" onPress={logOut}>
                            <AppText className="text-[--color-text-error]" fontFamily="medium">
                                {t('log_out_confirm')}
                            </AppText>
                        </Pressable>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            <Modal
                isOpen={changePwdNoticeOpen}
                onClose={() => setChangePwdNoticeOpen(false)}
                size="md"
            >
                <ModalBackdrop />
                <ModalContent>
                    <ModalBody className="px-6">
                        <AppText
                            className="text-[--color-text] text-center text-[18px] font-medium"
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
                            <AppText className="text-[--color-text]">
                                {tLocal.google_i_know}
                            </AppText>
                        </Pressable>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </View>
    )
}
