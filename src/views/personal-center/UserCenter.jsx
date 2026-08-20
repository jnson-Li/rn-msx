import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    ActivityIndicator,
    Keyboard,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from 'react-native'
import { Image } from 'expo-image'
import { isAndroidPasskeySupported } from '@/utils/passkeySupport'
import { useNavigation } from '@react-navigation/core'
import { useFocusEffect, useRoute } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HStack, VStack } from '@/components/ui'
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter } from '@/components/ui/modal'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSumsubKyc } from '@/hooks/useSumsubKyc'
import BottomCard from '@/components/BottomCard'
import BackuconV2 from '@/assets/icon/BackuconV2'
import BackIcon from '@/assets/icon/BackIcon'
import ModifyIcon from '@/assets/icon/ModifyIcon'
import { CloseIcon } from '@/assets/icon'
import Shield from '@/assets/icon/security_code/Shield'
import Query from '@/assets/icon/security_code/Query'
import CloseIconX from '@/assets/icon/CloseXIcon'
import RightCheck from '@/assets/icon/security_code/RightCheck'
import avatarLight from '@/assets/images/homeImgs/avatar.png'
import avatarDark from '@/assets/images/homeImgs/avatar_dark.png'
import UserCenterTabs from '@/views/personal-center/components/UserCenterTabs'
import InviteCodeBindSheet from '@/views/personal-center/components/InviteCodeBindSheet'
import SecurityVerificationRequiredPopup from '@/views/personal-center/components/SecurityVerificationRequiredPopup'
import DashedUnderlineText from '@/views/home/components/DashedUnderlineText'
import { obfuscateEmail } from '@/utils/utils'
import { truncateByChineseCharacterWidth } from '@/utils/marketRowSymbolDisplay'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'
import { updateUserProfile } from '@/api/user-profile'
import { bindPhishingCode, sendEmailCodeVerify } from '@/api/auth'
import { recordAccountActivity, ActivityType } from '@/utils/accountActivity'
import { clearServiceToken } from '@/utils/intercom'
import { clearSessionAndLogout } from '@/utils/logout'
import { removeSavedAccount } from '@/utils/accountStorage'
import { setUserInfo } from '@/store/slices/userslices'
import { resetMarketUiState } from '@/store/slices/market-slice'
import { clearAllMarketData } from '@/store/slices/market-data-slice'
import translations from '@/views/login/components/code-info'
import CodeInput from './components/CodeInput'
import AliyunCaptcha from '@/components/AliyunCaptcha'
import { buildAliyunCaptchaParams } from '@/utils/aliyun-captcha'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
    scale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import { isSupported as isPasskeySupported } from 'react-native-passkeys'
import NormalKeyIcon from '@/assets/icon/pass-key/NormalKeyIcon'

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
    tabScroll: {
        flex: 1,
    },
    tabScrollContent: {
        paddingBottom: proportionalVerticalScale(24),
    },
    tabsWrap: {
        flex: 1,
    },
    securityScroll: {
        flex: 1,
    },
    securityScrollContent: {
        paddingBottom: proportionalVerticalScale(24),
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
    rowValueCode: {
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
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
        textAlign: 'center',
        marginBottom: proportionalVerticalScale(16),
    },
    nicknameInput: {
        borderRadius: proportionalScale(10),
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(12),
        height: proportionalVerticalScale(42),
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    nicknameTip: {
        marginTop: proportionalVerticalScale(16),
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
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    logoutModalContent: {
        width: proportionalScale(320),
        paddingTop: proportionalVerticalScale(32),
    },
    recommendCard: {
        borderRadius: proportionalScale(12),
        padding: proportionalVerticalScale(12),
        marginBottom: proportionalVerticalScale(16),
        marginTop: proportionalVerticalScale(10),
        flexDirection: 'row',
        alignItems: 'center',
    },
    recommendText: {
        marginLeft: proportionalScale(12),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    recommendLink: {
        color: '#46B80F',
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    securitySectionTitle: {
        paddingVertical: scale(12),
        borderBottomWidth: 1,
        fontSize: scale(12),
    },
    recommendBadge: {
        marginLeft: proportionalScale(8),
        borderRadius: proportionalScale(5),
        paddingHorizontal: proportionalScale(6),
        paddingVertical: proportionalVerticalScale(2),
        backgroundColor: '#A8F128',
    },
    recommendBadgeText: {
        color: '#000',
        fontSize: proportionalFontScale(11),
        lineHeight: proportionalFontScale(15),
    },
    phishingPage: {
        flex: 1,
        paddingHorizontal: proportionalScale(16),
    },
    phishingHeader: {
        height: proportionalVerticalScale(48),
        alignItems: 'center',
        justifyContent: 'center',
    },
    phishingBackButton: {
        position: 'absolute',
        left: 0,
        top: proportionalVerticalScale(14),
    },
    phishingQueryButton: {
        position: 'absolute',
        right: 0,
        top: proportionalVerticalScale(16),
    },
    phishingTitle: {
        fontSize: proportionalFontScale(18),
        lineHeight: proportionalFontScale(24),
        fontWeight: '500',
    },
    phishingHeroTitle: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalFontScale(30),
        fontWeight: '600',
    },
    phishingDesc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
    },
    phishingWarning: {
        marginTop: proportionalVerticalScale(20),
        borderRadius: proportionalScale(12),
        padding: proportionalScale(8),
    },
    phishingWarningText: {
        fontSize: proportionalFontScale(12),
    },
    phishingLabel: {
        marginTop: proportionalVerticalScale(32),
        marginBottom: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
    phishingInputWrap: {
        height: proportionalVerticalScale(46),
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(16),
        flexDirection: 'row',
        alignItems: 'center',
    },
    phishingInput: {
        flex: 1,
        textAlign: 'left',
        fontSize: proportionalFontScale(16),
    },
    phishingClearButton: {
        width: proportionalScale(32),
        height: proportionalScale(32),
        alignItems: 'center',
        justifyContent: 'center',
    },
    phishingRule1: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: proportionalVerticalScale(12),
    },
    phishingRule: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: proportionalVerticalScale(8),
    },
    phishingRuleText: {
        marginLeft: proportionalScale(10),
        fontSize: proportionalFontScale(15),
        lineHeight: proportionalFontScale(22),
    },
    phishingExplainLink: {
        alignSelf: 'flex-start',
        marginTop: proportionalVerticalScale(28),
    },
    phishingButton: {
        marginTop: proportionalVerticalScale(28),
    },
    emailVerifyTitle: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalFontScale(30),
        fontWeight: '600',
    },
    emailVerifyDesc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    resendText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    sendCodeButton: {
        alignSelf: 'flex-end',
        borderRadius: proportionalScale(8),
        paddingHorizontal: proportionalScale(8),
        paddingVertical: proportionalVerticalScale(8),
    },
    sendCodeText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(16),
    },
    resultCodeBox: {
        marginTop: proportionalVerticalScale(32),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalScale(8),
        borderRadius: proportionalScale(8),
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    resultCode: {
        fontSize: proportionalFontScale(24),
        lineHeight: proportionalFontScale(30),
        fontWeight: '500',
    },
    bottomFixedButton: {
        marginTop: 'auto',
        marginBottom: proportionalVerticalScale(28),
    },
    explainTitle1: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    explainTitle: {
        marginTop: proportionalVerticalScale(24),
        fontSize: proportionalFontScale(16),
        fontWeight: '500',
    },
    explainBody: {
        marginTop: proportionalVerticalScale(16),
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(22),
    },
    explainButton: {
        marginTop: proportionalVerticalScale(28),
    },
    BottomCardCodeTitle: {
        fontSize: proportionalFontScale(20),
        fontWeight: '600',
    },
})

const getDisplayName = (userInfo) =>
    userInfo?.preference?.nickname || obfuscateEmail(userInfo?.email || '') || '--'

const getAvatarSource = (userInfo, theme) => {
    const avatar = userInfo?.preference?.avatar
    if (avatar) return { uri: avatar }
    return theme === 'light' ? avatarLight : avatarDark
}

const normalizePhishingCode = (value) => String(value || '').trim()

const isValidPhishingLength = (value) => {
    const normalized = normalizePhishingCode(value)
    return normalized.length >= 4 && normalized.length <= 20
}

const isValidPhishingFormat = (value) => /^[A-Za-z0-9]+$/.test(normalizePhishingCode(value))

const maskPhishingCode = (value) => {
    const normalized = normalizePhishingCode(value)
    if (!normalized) return ''
    return `${normalized.slice(0, 1)}${'*'.repeat(Math.max(normalized.length - 1, 3))}`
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
    const route = useRoute()
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { userInfo, theme, userType } = useSelector((state) => state.user)
    const tLocal = translations[i18n.language] || translations.en
    const nicknameSheetRef = useRef(null)
    const inviteCodeSheetRef = useRef(null)
    const phishingExplainSheetRef = useRef(null)
    const securityVerificationRequiredPopupRef = useRef(null)
    const aliyunCaptchaRef = useRef(null)
    const nicknameDraftRef = useRef(userInfo?.preference?.nickname || '')
    const phishingCountdownTimerRef = useRef(null)
    const uidCopyCooldownUntilRef = useRef(0)
    const [tabIndex, setTabIndex] = useState(() =>
        route.params?.initialTab === 'security' ? 1 : 0,
    )
    const [nickname, setNickname] = useState(userInfo?.preference?.nickname || '')
    const [nicknameInputKey, setNicknameInputKey] = useState(0)
    const [savingNickname, setSavingNickname] = useState(false)
    const [phishingStep, setPhishingStep] = useState(null)
    const [phishingCode, setPhishingCode] = useState('')
    const [emailCode, setEmailCode] = useState('')
    const [sendingPhishingCode, setSendingPhishingCode] = useState(false)
    const [bindingPhishingCode, setBindingPhishingCode] = useState(false)
    const [phishingCountdown, setPhishingCountdown] = useState(0)
    const [logOutModal, setLogOutModal] = useState(false)
    const [loggingOut, setLoggingOut] = useState(false)
    const [changePwdNoticeOpen, setChangePwdNoticeOpen] = useState(false)
    const isKyc = userInfo?.kyc === true
    const showInviteCodeBind = useMemo(() => {
        if (userInfo?.user_type === 'agent') return false
        if (userType?.userType === 2) return false
        if (userInfo?.preference?.referrer_id) return false
        if (!userInfo?.created_at) return false
        const createdAt = new Date(userInfo.created_at)
        const now = new Date()
        const diffDays = (now - createdAt) / (1000 * 60 * 60 * 24)
        if (diffDays > 15) return false
        return true
    }, [
        userInfo?.user_type,
        userType?.userType,
        userInfo?.preference?.referrer_id,
        userInfo?.created_at,
    ])
    const refreshUserProfile = useRefreshUserProfile()
    const { ensureKycPassed } = useSumsubKyc({ levelName: 'id-only', type: 'userCenter' })
    const savedPhishingCode = normalizePhishingCode(userInfo?.phishing_code)
    const hasPhishingCode = !!savedPhishingCode
    const displayedPhishingCode = maskPhishingCode(savedPhishingCode || phishingCode)
    const phishingLengthValid = isValidPhishingLength(phishingCode)
    const phishingFormatValid = isValidPhishingFormat(phishingCode)
    const phishingCodeValid = phishingLengthValid && phishingFormatValid
    const hasPassKey = userInfo?.passkey_enabled === true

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
        if (route.params?.initialTab !== 'security') return
        setTabIndex(1)
        navigation.setParams({ initialTab: undefined })
    }, [navigation, route.params?.initialTab])

    useFocusEffect(
        useCallback(() => {
            const successToast = route.params?.successToast
            if (successToast) {
                toast.show({
                    message: successToast,
                    type: 'success',
                })
                navigation.setParams({ successToast: undefined })
            }

            loadUserProfile()
        }, [loadUserProfile, navigation, route.params?.successToast, toast]),
    )

    useEffect(() => {
        return () => {
            if (phishingCountdownTimerRef.current) {
                clearInterval(phishingCountdownTimerRef.current)
            }
        }
    }, [])

    const startPhishingCountdown = useCallback(() => {
        setPhishingCountdown(60)

        if (phishingCountdownTimerRef.current) {
            clearInterval(phishingCountdownTimerRef.current)
        }

        phishingCountdownTimerRef.current = setInterval(() => {
            setPhishingCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(phishingCountdownTimerRef.current)
                    phishingCountdownTimerRef.current = null
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }, [])

    const resetPhishingCountdown = useCallback(() => {
        if (phishingCountdownTimerRef.current) {
            clearInterval(phishingCountdownTimerRef.current)
            phishingCountdownTimerRef.current = null
        }
        setPhishingCountdown(0)
    }, [])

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

    const openInviteCodeSheet = useCallback(() => {
        inviteCodeSheetRef.current?.open()
    }, [])
    const getKyc = useCallback(async () => {
        await ensureKycPassed()
        await loadUserProfile()
    }, [userInfo?.kyc])

    const saveNickname = useCallback(async () => {
        const nextNickname = nicknameDraftRef.current.trim()
        if (!nextNickname || savingNickname) return

        setSavingNickname(true)
        try {
            const result = await updateUserProfile({ nickname: nextNickname })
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

    const pendingDisable2FAHandler = useCallback(() => {
        navigation.push('PendingDisable2FA')
    }, [navigation])

    const openPhishingExplainSheet = useCallback(() => {
        phishingExplainSheetRef.current?.open()
    }, [])

    const handlePassKeyPress = useCallback(async () => {
        const iosVersion = Platform.OS === 'ios' ? parseInt(String(Platform.Version), 10) : null
        const androidApiLevel = Platform.OS === 'android' ? Number(Platform.Version) : null
        const isUnsupportedOS =
            (iosVersion !== null && iosVersion < 16) ||
            (androidApiLevel !== null && androidApiLevel < 28)

        if (isUnsupportedOS) {
            navigation.navigate('NotAllowedPassKey')
            return
        }

        if (!isPasskeySupported()) {
            navigation.navigate('PassKeyUnsupported')
            return
            // toast.show({ message: t('passkey_device_not_supported'), type: 'error' })
        }

        if (hasPassKey) {
            navigation.navigate('PassKeys')
            return
        }

        // Android 上国产（无稳定 GMS）品牌或无可用凭证提供方的设备，无法创建通行密钥
        if (Platform.OS === 'android') {
            const supported = await isAndroidPasskeySupported()
            if (!supported) {
                navigation.navigate('PassKeyUnsupported')
                return
            }
        }

        if (userInfo?.two_fa_enabled) {
            navigation.navigate('PassKey')
        } else {
            securityVerificationRequiredPopupRef.current?.open()
        }
    }, [navigation, userInfo?.two_fa_enabled, hasPassKey])

    const handleSetupAuthenticator = useCallback(() => {
        securityVerificationRequiredPopupRef.current?.close()
        googleverificationHandler()
    }, [googleverificationHandler])

    const openPhishingInput = useCallback(() => {
        resetPhishingCountdown()
        setPhishingCode('')
        setEmailCode('')
        setPhishingStep('input')
    }, [resetPhishingCountdown])

    const openPhishingEntry = useCallback(() => {
        if (hasPhishingCode) {
            setPhishingStep('result')
            return
        }
        openPhishingInput()
    }, [hasPhishingCode, openPhishingInput])

    const handlePhishingBack = useCallback(() => {
        if (phishingStep === 'email') {
            resetPhishingCountdown()
            setPhishingStep('input')
            return
        }

        setPhishingStep(null)
        setEmailCode('')
    }, [phishingStep, resetPhishingCountdown])

    const sendPhishingEmailCode = useCallback(async () => {
        if (sendingPhishingCode || phishingCountdown > 0 || !userInfo?.email) return false

        try {
            setSendingPhishingCode(true)

            const captchaResult = await aliyunCaptchaRef.current?.verify()
            if (!captchaResult?.captchaVerifyParam) return false

            const response = await sendEmailCodeVerify({
                email: userInfo.email,
                code_type: 'set_phishing_code',
                captcha_verify_param: buildAliyunCaptchaParams(captchaResult),
            })
            if (response?.extra?.code === 0) {
                toast.show({
                    message: t('bind_email_success_sent'),
                    type: 'success',
                    useModal: false,
                })
                startPhishingCountdown()
                return true
            }

            toast.show({
                message: response?.extra?.msg || t('change_email_error_send_failed'),
                type: 'error',
            })
            return false
        } catch (error) {
            console.error('[UserCenter] send phishing email code failed:', error)
            toast.show({
                message: t('change_email_error_send_failed'),
                type: 'error',
            })
            return false
        } finally {
            setSendingPhishingCode(false)
        }
    }, [
        phishingCountdown,
        phishingStep,
        sendingPhishingCode,
        startPhishingCountdown,
        t,
        toast,
        userInfo?.email,
    ])

    const handleConfirmPhishingCode = useCallback(async () => {
        if (!phishingCodeValid || sendingPhishingCode) return
        Keyboard.dismiss()
        const sent = await sendPhishingEmailCode()
        if (sent) {
            setEmailCode('')
            setPhishingStep('email')
        }
    }, [phishingCodeValid, sendPhishingEmailCode, sendingPhishingCode])

    const handleBindPhishingCode = useCallback(async () => {
        if (bindingPhishingCode || emailCode.length !== 6 || !userInfo?.email || !userInfo?.id) {
            return
        }

        try {
            setBindingPhishingCode(true)

            const response = await bindPhishingCode({
                email_code: emailCode,
                phishing_code: phishingCode,
            })
            if (response?.extra?.code === 0) {
                await refreshUserProfile()
                recordAccountActivity(
                    hasPhishingCode
                        ? ActivityType.UPDATE_PHISHING_CODE
                        : ActivityType.SET_PHISHING_CODE,
                )
                toast.show({
                    message: t('personal_center_phishing_set_success'),
                    type: 'success',
                })
                setPhishingStep('result')
                return
            }

            toast.show({
                message: response?.extra?.msg || t('commonall_resultpage_tag_failed'),
                type: 'error',
            })
        } catch (error) {
            console.error('[UserCenter] bind phishing code failed:', error)
            toast.show({
                message: t('commonall_resultpage_tag_failed'),
                type: 'error',
            })
        } finally {
            setBindingPhishingCode(false)
        }
    }, [
        bindingPhishingCode,
        emailCode,
        phishingCode,
        refreshUserProfile,
        t,
        toast,
        userInfo?.email,
        userInfo?.id,
    ])

    const logOut = useCallback(async () => {
        if (loggingOut) return

        // 弹窗保持打开并置为 loading，退出接口有网络往返，先关弹窗会让用户以为没点上
        setLoggingOut(true)
        try {
            // 主动退出代表该账号不再保留在本机账号列表中。必须在清空 Redux
            // 用户资料前保存并删除邮箱对应记录，否则 SwitchAccount 无法识别目标账号。
            const logoutEmail = userInfo?.email
            if (logoutEmail) {
                try {
                    await removeSavedAccount(logoutEmail)
                } catch (error) {
                    // 本地账号列表清理失败不能阻止用户退出登录。
                    console.error('[UserCenter] remove logged-out account failed:', error)
                }
            }
            await clearServiceToken()
            dispatch(resetMarketUiState())
            dispatch(clearAllMarketData())
            // 跳转登录页由 clearSessionAndLogout 内部统一处理，这里不要再 reset 一次
            await clearSessionAndLogout()
        } finally {
            // 成功路径下本页已被 reset 卸载，setState 是空操作；
            // 这里主要兜底异常路径，避免弹窗永远卡在 loading
            setLoggingOut(false)
            setLogOutModal(false)
        }
    }, [dispatch, loggingOut, userInfo?.email])

    const renderRow = useCallback(({ title, value, onPress, danger, right }) => {
        const content = (
            <HStack style={styles.row}>
                <AppText
                    className={danger ? '' : 'text-[--color-text]'}
                    style={[styles.rowTitle, danger && styles.dangerText]}
                    fontFamily="medium"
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
            <ScrollView
                style={styles.tabScroll}
                contentContainerStyle={styles.tabScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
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

                    {renderRow({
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
                    })}

                    {showInviteCodeBind &&
                        renderRow({
                            title: t('invite_share_invite_code'),
                            value: t('personal_center_invite_code_go_bind'),
                            onPress: openInviteCodeSheet,
                            right: (
                                <HStack className="items-center">
                                    <View style={styles.kycDot} />
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.rowValue}
                                        fontFamily="regular"
                                    >
                                        {t('personal_center_invite_code_go_bind')}
                                    </AppText>
                                </HStack>
                            ),
                        })}

                    {renderRow({
                        title: t('logout'),
                        danger: true,
                        onPress: () => setLogOutModal(true),
                        right: <View />,
                    })}
                </VStack>
            </ScrollView>
        ),
        [
            handleCopyUid,
            showInviteCodeBind,
            isKyc,
            openInviteCodeSheet,
            openNicknameSheet,
            renderRow,
            t,
            userInfo,
        ],
    )

    const SecurityScene = useCallback(
        () => (
            <ScrollView
                style={styles.tabScroll}
                contentContainerStyle={styles.tabScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <VStack style={styles.tabContent}>
                    {!hasPassKey ? (
                        <Pressable
                            style={[styles.recommendCard]}
                            onPress={handlePassKeyPress}
                            className="border border-[--color-border-line]"
                        >
                            <NormalKeyIcon size={proportionalScale(24)} />
                            <View>
                                <AppText
                                    className="text-[--color-text]"
                                    style={styles.recommendText}
                                    fontFamily="regular"
                                >
                                    {t('personal_center_passkey_recommend_tip')}
                                </AppText>
                                <AppText style={[styles.recommendText, styles.recommendLink]}>
                                    {t('personal_center_passkey_title')}
                                </AppText>
                            </View>
                        </Pressable>
                    ) : (
                        !hasPhishingCode && (
                            <Pressable
                                style={[styles.recommendCard]}
                                onPress={openPhishingInput}
                                className="border border-[--color-border-line]"
                            >
                                <Shield size={proportionalScale(26)} />
                                <View>
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.recommendText}
                                        fontFamily="regular"
                                    >
                                        {t('personal_center_phishing_recommend_tip')}
                                    </AppText>
                                    <AppText style={[styles.recommendText, styles.recommendLink]}>
                                        {t('personal_center_phishing_code')}
                                    </AppText>
                                </View>
                            </Pressable>
                        )
                    )}

                    <AppText
                        className="text-[--color-text-subtle] border-[--color-border-line]"
                        style={[styles.securitySectionTitle]}
                        fontFamily="regular"
                    >
                        {t('personal_center_phishing_advanced_security')}
                    </AppText>
                    {renderRow({
                        title: t('personal_center_passkey_title'),
                        value: hasPassKey
                            ? t('personal_center_passkey_manage')
                            : t('personal_center_passkey_unbound'),
                        onPress: handlePassKeyPress,
                        right: (
                            <HStack className="items-center justify-between flex-1">
                                {!hasPassKey && (
                                    <View style={styles.recommendBadge}>
                                        <AppText
                                            style={styles.recommendBadgeText}
                                            fontFamily="regular"
                                        >
                                            {t('personal_center_phishing_recommended')}
                                        </AppText>
                                    </View>
                                )}
                                <HStack className="items-center justify-end flex-1">
                                    {!hasPassKey && <View style={styles.kycDot} />}
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.rowValueCode}
                                        numberOfLines={1}
                                        fontFamily="regular"
                                    >
                                        {hasPassKey
                                            ? t('personal_center_passkey_manage')
                                            : t('personal_center_passkey_unbound')}
                                    </AppText>
                                </HStack>
                            </HStack>
                        ),
                    })}
                    {renderRow({
                        title: t('personal_center_phishing_code'),
                        value: hasPhishingCode
                            ? t('commonall_action_modify')
                            : t('personal_center_phishing_unset'),
                        onPress: openPhishingEntry,
                        right: (
                            <HStack className="items-center justify-between flex-1">
                                {!hasPhishingCode && (
                                    <View style={styles.recommendBadge}>
                                        <AppText
                                            style={styles.recommendBadgeText}
                                            fontFamily="regular"
                                        >
                                            {t('personal_center_phishing_recommended')}
                                        </AppText>
                                    </View>
                                )}
                                <HStack className="items-center justify-end flex-1">
                                    <AppText
                                        className="text-[--color-text-weak]"
                                        style={styles.rowValueCode}
                                        numberOfLines={1}
                                        fontFamily="regular"
                                    >
                                        {hasPhishingCode
                                            ? t('commonall_action_modify')
                                            : t('personal_center_phishing_unset')}
                                    </AppText>
                                </HStack>
                            </HStack>
                        ),
                    })}

                    <View style={{ height: scale(12) }} />

                    <AppText
                        className="text-[--color-text-subtle] border-b border-[--color-border-line]"
                        style={[styles.securitySectionTitle]}
                        fontFamily="regular"
                    >
                        {t('personal_center_verification_methods')}
                    </AppText>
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
                        value: userInfo?.disable_pending
                            ? tLocal.stonks_authenticator_app_cancel_unbind
                            : userInfo?.two_fa_enabled
                              ? t('status_bound')
                              : tLocal.security_unbound,
                        onPress: userInfo?.disable_pending
                            ? pendingDisable2FAHandler
                            : googleverificationHandler,
                    })}

                    <AppText
                        className="text-[--color-text-subtle] border-[--color-border-line]"
                        style={[styles.securitySectionTitle]}
                        fontFamily="regular"
                    >
                        {t('personal_center_account_management')}
                    </AppText>
                    {renderRow({
                        title: t('personal_center_account_activity'),
                        onPress: () => navigation.navigate('AccountActivity'),
                    })}
                    {renderRow({
                        title: t('personal_center_device_management'),
                        onPress: () => navigation.navigate('DeviceManagement'),
                    })}
                </VStack>
            </ScrollView>
        ),
        [
            googleverificationHandler,
            pendingDisable2FAHandler,
            handleChangeLoginPassword,
            handleCopyEmail,
            handlePassKeyPress,
            hasPassKey,
            hasPhishingCode,
            navigation,
            openPhishingEntry,
            openPhishingInput,
            renderRow,
            t,
            theme,
            tLocal.security_login_password,
            tLocal.security_unbound,
            tLocal.stonks_authenticator_app,
            tLocal.stonks_authenticator_app_cancel_unbind,
            userInfo?.disable_pending,
            userInfo?.email,
            userInfo?.two_fa_enabled,
        ],
    )

    const renderScene = useCallback(
        ({ route }) => {
            switch (route.key) {
                case 'profile':
                    return ProfileScene()
                case 'security':
                    return SecurityScene()
                default:
                    return null
            }
        },
        [ProfileScene, SecurityScene],
    )

    const renderPhishingExplainSheet = () => (
        <BottomCard ref={phishingExplainSheetRef}>
            <View style={styles.sheetContent}>
                <HStack className="items-center justify-between">
                    <AppText
                        className="text-[--color-text]"
                        style={styles.BottomCardCodeTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_phishing_code')}
                    </AppText>
                    <Pressable onPress={() => phishingExplainSheetRef.current?.close()}>
                        <CloseIconX size={proportionalScale(24)} />
                    </Pressable>
                </HStack>
                <AppText
                    className="text-[--color-text]"
                    style={styles.explainTitle1}
                    fontFamily="medium"
                >
                    {t('personal_center_phishing_how_title')}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.explainBody}
                    fontFamily="regular"
                >
                    {t('personal_center_phishing_how_body')}
                </AppText>
                <AppText
                    className="text-[--color-text]"
                    style={styles.explainTitle}
                    fontFamily="medium"
                >
                    {t('personal_center_phishing_risk_title')}
                </AppText>
                <AppText
                    className="text-[--color-text-weak]"
                    style={styles.explainBody}
                    fontFamily="regular"
                >
                    {t('personal_center_phishing_risk_body')}
                </AppText>
                <AppButton
                    className="flex-1 mt-6 rounded-full"
                    style={styles.authButton}
                    textStyle={styles.authButtonText}
                    textClassName="font-medium"
                    onPress={() => phishingExplainSheetRef.current?.close()}
                    type="contrast"
                >
                    {t('ok_component_okline_common_confirm')}
                </AppButton>
            </View>
        </BottomCard>
    )

    if (phishingStep === 'input') {
        return (
            <View
                className="bg-[--bg-color]"
                style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
            >
                <View style={styles.phishingPage}>
                    <View style={styles.phishingHeader}>
                        <Pressable style={styles.phishingBackButton} onPress={handlePhishingBack}>
                            <BackIcon size={proportionalScale(24)} />
                        </Pressable>
                        <AppText
                            className="text-[--color-text]"
                            style={styles.phishingTitle}
                            fontFamily="medium"
                        >
                            {t('personal_center_phishing_code')}
                        </AppText>
                    </View>

                    <View style={styles.phishingWarning} className="bg-[--background-color-bg-tip]">
                        <AppText
                            style={styles.phishingWarningText}
                            className="text-[--color-text-warning]"
                            fontFamily="regular"
                        >
                            {t('personal_center_phishing_warning')}
                        </AppText>
                    </View>

                    <AppText
                        className="text-[--color-text]"
                        style={styles.phishingLabel}
                        fontFamily="medium"
                    >
                        {t('personal_center_phishing_code')}
                    </AppText>
                    <View
                        style={[styles.phishingInputWrap]}
                        className={`border ${
                            phishingCode
                                ? 'border-[--color-text]'
                                : 'border-[--color-border-line-disable]'
                        }`}
                    >
                        <TextInput
                            value={phishingCode}
                            onChangeText={(value) =>
                                setPhishingCode(value.replace(/[^A-Za-z0-9]/g, '').slice(0, 20))
                            }
                            placeholder={t('personal_center_phishing_placeholder')}
                            placeholderTextColor="#999"
                            autoCapitalize="characters"
                            autoCorrect={false}
                            style={[
                                styles.phishingInput,
                                { color: theme === 'dark' ? '#fff' : '#000' },
                            ]}
                        />
                        {!!phishingCode && (
                            <Pressable
                                style={styles.phishingClearButton}
                                onPress={() => setPhishingCode('')}
                            >
                                <CloseIcon size={proportionalScale(16)} />
                            </Pressable>
                        )}
                    </View>

                    <View style={styles.phishingRule1}>
                        <RightCheck size={proportionalScale(16)} status={phishingLengthValid} />
                        <AppText
                            style={[
                                styles.phishingRuleText,
                                { color: phishingLengthValid ? '#46B80F' : '#999' },
                            ]}
                        >
                            {t('personal_center_phishing_rule_length')}
                        </AppText>
                    </View>
                    <View style={styles.phishingRule}>
                        <RightCheck size={proportionalScale(16)} status={phishingFormatValid} />
                        <AppText
                            style={[
                                styles.phishingRuleText,
                                { color: phishingFormatValid ? '#46B80F' : '#999' },
                            ]}
                        >
                            {t('personal_center_phishing_rule_format')}
                        </AppText>
                    </View>

                    <Pressable
                        style={styles.phishingExplainLink}
                        onPress={openPhishingExplainSheet}
                    >
                        <DashedUnderlineText
                            className="'text-[--color-text-weak]'"
                            style={{ fontSize: proportionalFontScale(14) }}
                        >
                            {t('personal_center_phishing_description')}
                        </DashedUnderlineText>
                    </Pressable>

                    <AppButton
                        className="mt-6 rounded-full"
                        style={styles.authButton}
                        textStyle={styles.authButtonText}
                        textClassName="font-medium"
                        onPress={handleConfirmPhishingCode}
                        disabled={!phishingCodeValid || sendingPhishingCode}
                        type="contrast"
                    >
                        {sendingPhishingCode ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            t('ok_component_okline_common_confirm')
                        )}
                    </AppButton>
                </View>

                <AliyunCaptcha ref={aliyunCaptchaRef} lang={i18n.language} timeout={30000} />
                {renderPhishingExplainSheet()}
            </View>
        )
    }

    if (phishingStep === 'email') {
        return (
            <View
                className="bg-[--bg-color]"
                style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
            >
                <View style={styles.phishingPage}>
                    <View style={styles.phishingHeader}>
                        <Pressable style={styles.phishingBackButton} onPress={handlePhishingBack}>
                            <BackIcon size={proportionalScale(24)} />
                        </Pressable>
                    </View>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.emailVerifyTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_phishing_email_verify_title')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.emailVerifyDesc}
                        fontFamily="regular"
                    >
                        {t('personal_center_phishing_email_sent_prefix')}{' '}
                        <AppText className="text-[--color-text]" fontFamily="regular">
                            {obfuscateEmail(userInfo?.email || '--')}
                        </AppText>
                        {t('personal_center_phishing_email_sent_suffix')}
                    </AppText>

                    <CodeInput getCodeValue={setEmailCode} />

                    <Pressable
                        className={`mt-3`}
                        style={styles.sendCodeButton}
                        disabled={sendingPhishingCode || phishingCountdown > 0}
                        onPress={() => {
                            if (sendingPhishingCode || phishingCountdown > 0) return
                            sendPhishingEmailCode()
                        }}
                    >
                        <AppText
                            className={`text-[12px] font-medium ${
                                phishingCountdown > 0
                                    ? 'text-[--color-text-subtle]'
                                    : 'text-[--color-text-green-deep]'
                            }`}
                            style={[styles.resendText]}
                            fontFamily="medium"
                        >
                            {phishingCountdown > 0
                                ? t('personal_center_phishing_resend_countdown', {
                                      seconds: phishingCountdown,
                                  })
                                : sendingPhishingCode
                                  ? t('personal_center_phishing_sending')
                                  : t('personal_center_phishing_resend')}
                        </AppText>
                    </Pressable>

                    <AppButton
                        className="mt-6 rounded-full"
                        style={styles.authButton}
                        textStyle={styles.authButtonText}
                        textClassName="font-medium"
                        onPress={handleBindPhishingCode}
                        disabled={emailCode.length !== 6 || bindingPhishingCode}
                        type="contrast"
                    >
                        {bindingPhishingCode ? (
                            <ActivityIndicator size="small" color="#D9D9D9" />
                        ) : (
                            t('personal_center_phishing_next')
                        )}
                    </AppButton>
                </View>
                <AliyunCaptcha ref={aliyunCaptchaRef} lang={i18n.language} timeout={30000} />
            </View>
        )
    }

    if (phishingStep === 'result') {
        return (
            <View
                className="bg-[--bg-color]"
                style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
            >
                <View style={styles.phishingPage}>
                    <View style={styles.phishingHeader}>
                        <Pressable style={styles.phishingBackButton} onPress={handlePhishingBack}>
                            <BackIcon size={proportionalScale(24)} />
                        </Pressable>
                        <Pressable
                            style={styles.phishingQueryButton}
                            onPress={openPhishingExplainSheet}
                        >
                            <Query size={proportionalScale(22)} />
                        </Pressable>
                    </View>
                    <AppText
                        className="text-[--color-text]"
                        style={styles.phishingHeroTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_phishing_code')}
                    </AppText>
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.phishingDesc}
                        fontFamily="regular"
                    >
                        {t('personal_center_phishing_result_desc')}
                    </AppText>

                    <View
                        className="bg-[--color-background-primary100] border-[--color-border-line-disable]"
                        style={[styles.resultCodeBox]}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.resultCode}
                            fontFamily="medium"
                        >
                            {displayedPhishingCode || '--'}
                        </AppText>
                    </View>
                </View>
                <AppButton
                    className="mx-4 mb-6 rounded-full"
                    style={styles.authButton}
                    textStyle={styles.authButtonText}
                    textClassName="font-medium"
                    onPress={openPhishingInput}
                    type="contrast"
                >
                    {t('personal_center_phishing_change')}
                </AppButton>
                {renderPhishingExplainSheet()}
            </View>
        )
    }

    return (
        <View
            className="bg-[--bg-color]"
            style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        >
            <View style={styles.header}>
                <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
                    <BackuconV2 size={proportionalScale(22)} />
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

            <View style={styles.tabsWrap}>
                <UserCenterTabs
                    index={tabIndex}
                    routes={routes}
                    onIndexChange={setTabIndex}
                    renderScene={renderScene}
                />
            </View>

            <InviteCodeBindSheet ref={inviteCodeSheetRef} />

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
                        className="text-[--color-text-subtle]"
                        style={styles.nicknameTip}
                        fontFamily="regular"
                    >
                        {t('personal_center_nickname_tip')}
                    </AppText>

                    <AppButton
                        className="mt-5 rounded-full"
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

            <SecurityVerificationRequiredPopup
                ref={securityVerificationRequiredPopupRef}
                twoFaEnabled={userInfo?.two_fa_enabled}
                onSetupAuthenticator={handleSetupAuthenticator}
            />

            <Modal
                isOpen={logOutModal}
                onClose={() => setLogOutModal(false)}
                closeOnOverlayClick={!loggingOut}
                isKeyboardDismissable={!loggingOut}
            >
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
                            disabled={loggingOut}
                        >
                            <AppText
                                className={`text-[16px] ${
                                    loggingOut
                                        ? 'text-[--color-text-subtle]'
                                        : 'text-[--color-text]'
                                }`}
                                fontFamily="medium"
                            >
                                {t('colisting_general_btn_cancel')}
                            </AppText>
                        </Pressable>
                        <View className="border-r border-[--color-border-line] h-full" />
                        <Pressable
                            className="items-center justify-center flex-1"
                            onPress={logOut}
                            disabled={loggingOut}
                        >
                            {loggingOut ? (
                                <ActivityIndicator
                                    size="small"
                                    color={jsTheme[theme]?.colorTextError}
                                />
                            ) : (
                                <AppText
                                    className="text-[--color-text-error] text-[16px]"
                                    fontFamily="medium"
                                >
                                    {t('log_out_confirm')}
                                </AppText>
                            )}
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
