import React, { useCallback, useMemo, useState, useRef, useEffect, useLayoutEffect } from 'react'
import {
    View,
    TouchableOpacity,
    ScrollView,
    Image,
    StyleSheet,
    Dimensions,
    Pressable,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { obfuscateEmail } from '@/utils/utils'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { clearUser, setLoginOrRegister } from '@/store/slices/userslices'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import { getUserType } from '@/api/auth'
import { getTransferInfo, xcardRechargeRate } from '@/api/xcard'
import pkg from '../../../package.json'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import {
    Button as UIButton,
    ButtonText,
    ButtonSpinner,
    ButtonIcon,
    ButtonGroup,
} from '@/components/ui/button'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import BackuconV2 from '@/assets/icon/BackuconV2' // 个人中心返回
import HomeService from '@/assets/icon/HomeService'
import { useToast } from '@/hooks/useToast.jsx'
import {
    PersonalTransferIcon,
    CardManageIcon,
    RwaIcon,
    RwaContractIcon,
    SpotContractIcon,
    AnnouncementCenterIcon,
    WelfareCenterIcon,
    MaiPointIcon,
    OnlineServiceIcon,
    PreferenceSettingIcon,
    RechargeRecordIcon,
    WithdrawalRecordIcon,
    TransferRecordIcon,
    GlobalRemitIcon,
    WalletIcon,
    CopyIcon,
    CalendarIcon,
} from '@/assets/icon'
import { Icon as GUIcon, CloseIcon } from '@/components/ui/icon'
import { Heading } from '@/components/ui/heading'
import CardBindingPop from '@/views/accont/components/CardBindingPop'
import NotYetOpen from '@/components/NotYetOpen'
import { useWalletH5Access } from '@/hooks/useWalletH5Access'
import { showCustomerService } from '@/utils/intercom'
import { proportStyles } from '@/styles/proportStyles'
import { APP_VERSION_CHECK_CACHE_KEY, hasNewAppVersion } from '@/utils/appVersion'
import avatarLight from '@/assets/images/homeImgs/avatar.png'
import avatarDark from '@/assets/images/homeImgs/avatar_dark.png'
import {
    moderateScale,
    moderateVerticalScale,
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
const { width } = Dimensions.get('window')
const adaptiveFont = (size) => {
    const scaled = moderateScale(size, 1.0)
    if (width <= 360) return Math.min(size + 0.5, scaled)
    if (width <= 390) return Math.min(size + 1.0, scaled)
    return Math.max(size + 1.2, moderateScale(size, 1.2))
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingBottom: moderateVerticalScale(40, 0.9),
    },
    profileCard: {
        paddingTop: moderateVerticalScale(14),
        borderRadius: moderateScale(16, 0.9),
        marginBottom: proportionalVerticalScale(32),
    },
    avatar: {
        width: moderateScale(60, 0.9),
        height: moderateScale(60, 0.9),
        borderRadius: moderateScale(30, 0.9),
        marginRight: moderateScale(16, 0.9),
    },
    userName: {
        fontSize: adaptiveFont(18),
        marginBottom: moderateVerticalScale(2, 0.9),
    },
    uidText: {
        fontSize: adaptiveFont(12),
        lineHeight: adaptiveFont(12),
        marginBottom: moderateVerticalScale(6, 0.9),
    },
    kycBadge: {
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderRadius: moderateScale(5, 0.9),
        paddingHorizontal: moderateScale(8, 0.9),
        paddingVertical: moderateVerticalScale(2, 0.9),
    },
    kycBadgeText: {
        fontSize: adaptiveFont(12),
        lineHeight: adaptiveFont(16),
    },
    profileArrow: {
        marginLeft: moderateScale(12, 0.9),
        transform: [{ rotate: '180deg' }],
    },
    guestTitle: {
        fontSize: adaptiveFont(18),
    },
    guestSlogan: {
        fontSize: adaptiveFont(12),
    },
    guestSection: {
        gap: moderateVerticalScale(8, 0.9),
    },
    authActions: {
        marginBottom: proportionalVerticalScale(32),
        gap: proportionalScale(24),
    },
    authButton: {
        height: proportionalVerticalScale(40),
    },
    authButtonText: {
        fontSize: proportionalFontScale(14),
    },
    section: {
        marginBottom: moderateVerticalScale(10, 0.9),
    },
    sectionTitle: {
        fontSize: adaptiveFont(16),
        marginBottom: moderateVerticalScale(25, 0.9),
    },
    gridItem: {
        marginBottom: moderateVerticalScale(24, 0.9),
    },
    gridIconWrap: {
        marginBottom: moderateVerticalScale(8, 0.9),
    },
    gridText: {
        fontSize: adaptiveFont(12),
        alignSelf: 'stretch',
        textAlign: 'center',
    },
    logoutTitle: {
        fontSize: adaptiveFont(18),
    },
    logoutTip: {
        fontSize: adaptiveFont(14),
    },
    logoutBtn: {
        fontSize: adaptiveFont(16),
    },
    aboutCard: {
        minHeight: proportionalVerticalScale(64),
        borderRadius: moderateScale(16, 0.9),
        borderWidth: 1,
        paddingHorizontal: moderateScale(20, 0.9),
        marginTop: moderateVerticalScale(20, 0.9),
        marginBottom: moderateVerticalScale(24, 0.9),
    },
    aboutTitle: {
        fontSize: adaptiveFont(18),
        lineHeight: adaptiveFont(24),
        fontWeight: '600',
    },
    aboutValue: {
        fontSize: adaptiveFont(16),
        lineHeight: adaptiveFont(22),
    },
    updateDot: {
        width: moderateScale(6, 0.9),
        height: moderateScale(6, 0.9),
        borderRadius: moderateScale(3, 0.9),
        backgroundColor: '#EB4D55',
        marginRight: moderateScale(8, 0.9),
    },
})

const QUICK_ACCESS_ITEMS = [
    {
        key: 'recharge',
        label: '充值',
        labelKey: 'ipo_subscribe_deposit',
        icon: <RechargeRecordIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'withdrawal',
        label: '提现',
        labelKey: 'account_asset_withdraw',
        icon: <WithdrawalRecordIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'campaign',
        label: '划转',
        labelKey: 'account_asset_transfer',
        icon: <PersonalTransferIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'wallet',
        label: '钱包',
        labelKey: 'commonall_enterfield_title_wallet',
        icon: <WalletIcon size={22} />,
        needLogin: true,
    },
    {
        key: 'calendar',
        label: '分红日历',
        labelKey: 'stonks_dividend',
        icon: <CalendarIcon size={22} />,
        needLogin: true,
    },
    // {
    //     key: 'TransferRecord',
    //     label: '全球速汇',
    //     labelKey: 'xcard_transfer',
    //     icon: <GlobalRemitIcon size={22} />,
    //     needLogin: true,
    // },
    // {
    //     key: 'CardManage',
    //     label: '卡片管理',
    //     labelKey: 'xcard_card_management',
    //     icon: <CardManageIcon size={22} />,
    //     needLogin: true,
    // },
]

const POPULAR_ITEMS = [
    {
        key: 'rwa',
        label: 'RWA',
        labelKey: 'personal_center_rwa',
        icon: <RwaIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'rwacontract',
        label: 'RWA合约',
        labelKey: 'personal_center_rwa_contract',
        icon: <RwaContractIcon size={22} />,
        needLogin: false,
    },
    {
        key: 'bbcontract',
        label: '币币合约',
        labelKey: 'personal_center_spot_contract',
        icon: <SpotContractIcon size={22} />,
        needLogin: false,
    },
]

// 更多
const MORE_ITEMS = [
    {
        key: 'announcement',
        label: '公告中心',
        labelKey: 'account_asset_announcement_center',
        icon: <AnnouncementCenterIcon size={22} />,
        needLogin: false,
    },
    // {
    //     key: 'welfare',
    //     label: '福利中心',
    //     labelKey: 'personal_center_welfare_center',
    //     icon: <WelfareCenterIcon size={22} />,
    //     needLogin: false,
    // },
    {
        key: 'maipoint',
        label: '麦点',
        labelKey: 'personal_center_maipoint',
        icon: <MaiPointIcon size={22} />,
        needLogin: false,
    },
]

// 帮助
const HELP_ITEMS = [
    {
        key: 'online',
        label: '在线客服',
        labelKey: 'account_asset_online_support',
        icon: <OnlineServiceIcon size={22} />,
        needLogin: false,
    },
]
export default function PersonalCenter({ navigation }) {
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const userInfo = useSelector((state) => state.user.userInfo)
    const theme = useSelector((state) => state.user.theme)
    const isLogin = useSelector((state) => state.user.isLoggedIn)
    const colors = jsTheme[theme]
    const isFocused = useIsFocused()
    const isUserRechageRef = useRef(null)
    const [bindcardcontent, setBindcardcontent] = useState('xcard_bind_card_before_recharge')
    /** UID 复制：2s 内忽略重复点击 */
    const uidCopyCooldownUntilRef = useRef(0)
    // 当前用户来源
    const [userType, setUserType] = useState(null)
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)
    console.log('[ userInfo ] >', userInfo)
    const toast = useToast()
    const { t } = useTranslation()
    const [appVersionInfo, setAppVersionInfo] = useState(null)
    const hasNewVersion = hasNewAppVersion(appVersionInfo?.latestVersion, pkg.version)
    const displayName =
        userInfo?.preference?.nickname || obfuscateEmail(userInfo?.email || '') || 'MSX'
    const avatarSource = userInfo?.preference?.avatar
        ? { uri: userInfo.preference.avatar }
        : theme === 'light'
          ? avatarLight
          : avatarDark
    const isKyc = userInfo?.kyc === true

    useLayoutEffect(() => {
        navigation.setOptions({
            headerLeft: () => {
                return (
                    <Pressable onPress={() => navigation.goBack()}>
                        <BackuconV2 size={proportionalScale(24)} />
                    </Pressable>
                )
            },
            headerRight: () => (
                <View className="flex-row items-center" style={{ gap: proportionalScale(20) }}>
                    <Pressable onPress={showCustomerService}>
                        <HomeService size={proportionalScale(24)} />
                    </Pressable>
                    <Pressable onPress={() => navigation.navigate('PreferenceSettings')}>
                        <PreferenceSettingIcon size={proportionalScale(24)} />
                    </Pressable>
                </View>
            ),
        })
    }, [navigation])

    useFocusEffect(
        useCallback(() => {
            let disposed = false

            const loadCachedAppVersion = async () => {
                try {
                    const cachedValue = await AsyncStorage.getItem(APP_VERSION_CHECK_CACHE_KEY)
                    const versionInfo = cachedValue ? JSON.parse(cachedValue) : null

                    if (!disposed) {
                        setAppVersionInfo(versionInfo || null)
                    }
                } catch (error) {
                    console.log('[PersonalCenterAppVersionCache] failed:', error?.message || error)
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

    useEffect(() => {
        if (!userInfo?.email) return
        getUserType({ email: userInfo?.email })
            .then((res) => {
                console.log('[ getUserType ] >', res)
                setUserType(res.data?.userType) //res.data?.userType
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
        xcardRechargeRate().then((res) => {
            isUserRechageRef.current = res.data?.hasBindCard
        })
    }, [isFocused, userInfo?.email])

    const handleQuickItemPress = useCallback(
        (item) => {
            switch (item.key) {
                case 'recharge':
                    // if (userType == null) return
                    // 判断当前用户来源 1:老用户 2:xcard用户
                    if ((userType && userType === 1) || isUserRechageRef.current) {
                        navigation.navigate('SelectAssetScreen', {
                            type: 'receive',
                        })
                        return
                    }

                    setBindcardcontent('xcard_bind_card_before_recharge')
                    setBindCardPresentKey((k) => k + 1)
                    setBindCardPopVisible(true)
                    // if (isUserRechageRef.current === null) {
                    //     return
                    // }
                    // if (isUserRechageRef.current) {
                    //     navigation.navigate('SelectAssetScreen', {
                    //         type: 'receive',
                    //     })
                    // } else {
                    //     setBindcardcontent('xcard_bind_card_before_recharge')
                    //     setBindCardPresentKey((k) => k + 1)
                    //     setBindCardPopVisible(true)
                    // }

                    break
                case 'withdrawal':
                    navigation.navigate('SelectAssetScreen', {
                        type: 'send',
                    })
                    break
                case 'campaign':
                    if (userType && userType === 1) {
                        setNotYetOpenSheet((s) => ({
                            visible: true,
                            presentKey: s.presentKey + 1,
                        }))
                        return
                    }
                    navigation.navigate('Transfer')
                    break
                case 'wallet':
                    navigation.navigate('BottomTabs', { screen: 'Wallet' })
                    break
                case 'calendar':
                    navigation.navigate('Calendar')
                    break
                case 'TransferRecord':
                    if (userType == null) return

                    // 判断当前用户来源 1:老用户 2:xcard用户
                    if (userType && userType === 1) {
                        navigation.navigate('GlobalTransfer')
                        return
                    }
                    if (isUserRechageRef.current === null) {
                        return
                    }

                    if (isUserRechageRef.current) {
                        navigation.navigate('GlobalTransfer')
                    } else {
                        setBindcardcontent('xcard_bind_card_before_transfer')
                        setBindCardPresentKey((k) => k + 1)
                        setBindCardPopVisible(true)
                    }
                    break
                default:
                    console.log('Quick item pressed:', item.key)
            }
        },
        [navigation, userType],
    )

    const handlePopularItemPress = (item) => {
        switch (item.key) {
            case 'rwa':
                // TODO: 你要去的 RWA 页面
                // navigation.navigate('Stonks100ChartDetailsV2', {
                //     symbol: 'NVDA',
                // })
                navigation.navigate('BottomTabs', {
                    screen: 'ContractPage',
                    params: {
                        mode: 'spot',
                        symbol: 'NVDA',
                    },
                })
                break
            case 'rwacontract':
                navigation.navigate('BottomTabs', {
                    screen: 'ContractPage',
                    params: {
                        mode: 'rwaContract',
                        symbol: 'AAPL',
                    },
                })
                break
            case 'bbcontract':
                navigation.navigate('BottomTabs', {
                    screen: 'ContractPage',
                    params: {
                        mode: 'cryptoContract',
                        symbol: 'SOLUSDT',
                    },
                })
                break
            default:
                console.log('Popular item pressed:', item.key)
        }
    }

    const handleMoreItemPress = (item) => {
        // TODO: 根据实际业务路由补充 navigation.navigate
        // console.log('More item pressed:', item.key)
        switch (item.key) {
            case 'announcement':
                navigation.navigate('Announcement')
                break
            case 'welfare':
                break
            case 'maipoint':
                navigation.navigate('News')
                break
            default:
                console.log('More item pressed:', item.key)
        }
    }

    const handleHelpItemPress = (item) => {
        switch (item.key) {
            case 'security':
                navigation.navigate('SafetyCenter')
                break
            case 'online':
                showCustomerService()
                break
            case 'preference':
                navigation.navigate('PreferenceSettings')
                break
            case 'check':
                navigation.navigate('About')
                break
            default:
                console.log('Help item pressed:', item.key)
        }
    }

    const handleCopyUid = useCallback(() => {
        const now = Date.now()
        if (now < uidCopyCooldownUntilRef.current) return
        uidCopyCooldownUntilRef.current = now + 2000

        useCopyToClipboard(String(userInfo.id))
            .then(() => {
                toast.show({
                    message: t('commonall_toast_text_copied'),
                    type: 'success',
                })
            })
            .catch((e) => {
                console.error(e)
                toast.show({
                    message:
                        t('colisting_share_btn_copy_link') + t('commonall_resultpage_tag_failed'),
                    type: 'error',
                })
            })
    }, [userInfo.id, t, toast])

    const renderGridItem = (item, onPress) => {
        return (
            <Pressable
                key={item.key}
                activeOpacity={0.8}
                style={styles.gridItem}
                className="items-center w-1/4"
                onPress={onPress ? () => onPress(item) : undefined}
            >
                <View className="items-center justify-center " style={styles.gridIconWrap}>
                    {item.icon}
                </View>
                <AppText
                    className="font-[400] leading-normal text-center text-[--color-text]"
                    style={[styles.gridText, { color: colors.colorText }]}
                    fontFamily="regular"
                >
                    {item.labelKey ? t(item.labelKey) : item.label}
                </AppText>
            </Pressable>
        )
    }

    const getAvailableQuickEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = QUICK_ACCESS_ITEMS
        } else {
            NEED_RENDER = QUICK_ACCESS_ITEMS.filter((item) => !item.needLogin === true)
        }

        if (NEED_RENDER.length === 0) return null

        return (
            <View style={styles.section}>
                <AppText
                    className="font-medium leading-normal"
                    style={[styles.sectionTitle, { color: colors.colorTextPrimary }]}
                    fontFamily="medium"
                >
                    {t('personal_center_common_functions')}
                </AppText>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handleQuickItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t, handleQuickItemPress])

    const getAvailablePopularEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = POPULAR_ITEMS
        } else {
            NEED_RENDER = POPULAR_ITEMS.filter((item) => !item.needLogin === true)
        }
        console.log('POPULAR_ITEMS', NEED_RENDER)
        if (NEED_RENDER.length === 0) return null

        return (
            <View style={styles.section}>
                <AppText
                    className="font-medium leading-normal"
                    style={[styles.sectionTitle, { color: colors.colorTextPrimary }]}
                    fontFamily="medium"
                >
                    {t('personal_center_trading')}
                </AppText>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handlePopularItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t])

    const getAvailableMoreEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = MORE_ITEMS
        } else {
            NEED_RENDER = MORE_ITEMS.filter((item) => !item.needLogin === true)
        }

        if (NEED_RENDER.length === 0) return null

        return (
            <View style={styles.section}>
                <AppText
                    className="font-medium leading-normal"
                    style={[styles.sectionTitle, { color: colors.colorTextPrimary }]}
                    fontFamily="medium"
                >
                    {t('personal_center_more')}
                </AppText>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handleMoreItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t])

    const getAvailableHelpEntries = useCallback(() => {
        let NEED_RENDER

        if (isLogin) {
            NEED_RENDER = HELP_ITEMS
        } else {
            NEED_RENDER = HELP_ITEMS.filter((item) => !item.needLogin === true)
        }

        if (NEED_RENDER.length === 0) return null

        return (
            <View style={styles.section}>
                <AppText
                    className="font-medium leading-normal"
                    style={[styles.sectionTitle, { color: colors.colorTextPrimary }]}
                    fontFamily="medium"
                >
                    {t('personal_center_help')}
                </AppText>
                <View className="flex-row flex-wrap">
                    {NEED_RENDER.map((item) => renderGridItem(item, handleHelpItemPress))}
                </View>
            </View>
        )
    }, [isLogin, theme, t])

    return (
        <View className="flex-1 bg-[--color-bg] px-5" style={{ paddingBottom: insets.bottom }}>
            <ScrollView
                bounces={false}
                className="flex-1 "
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.contentContainer}
            >
                {/* 用户信息卡片 */}
                <Pressable
                    // activeOpacity={0.8}
                    className="flex-row items-center"
                    style={styles.profileCard}
                    onPress={() => {
                        if (isLogin) navigation.navigate('UserCenter')
                    }}
                >
                    <Image source={avatarSource} style={styles.avatar} />
                    {isLogin ? (
                        <View className="flex-col flex-1" style={[proportStyles.gap8]}>
                            <AppText
                                className="font-[600] leading-normal"
                                style={[styles.userName, { color: colors.colorTextPrimary }]}
                                numberOfLines={1}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {displayName}
                            </AppText>
                            {/* <CopyIcon size={16}  /> */}
                            <Pressable
                                activeOpacity={0.8}
                                className="flex-row items-start gap-[4px]"
                                onPress={() => handleCopyUid(userInfo.id)}
                            >
                                <AppText
                                    className="font-[400] leading-normal text-[--color-text-weak]"
                                    style={[
                                        proportStyles.fs14,
                                        proportStyles.lh16,
                                        { includeFontPadding: false },
                                    ]}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    UID: {userInfo.id}
                                </AppText>
                                <View style={{ marginTop: -2 }}>
                                    <CopyIcon size={20} />
                                </View>
                            </Pressable>
                            <View
                                className="flex-row items-center justify-center"
                                style={[
                                    styles.kycBadge,
                                    {
                                        borderColor: isKyc
                                            ? colors.colorText
                                            : colors.colorBorderLine,
                                    },
                                ]}
                            >
                                <AppText
                                    className="font-[400] leading-normal"
                                    style={[
                                        styles.kycBadgeText,
                                        {
                                            color: isKyc
                                                ? colors.colorText
                                                : colors.colorTextSubtleWeak,
                                        },
                                    ]}
                                    fontFamily="regular"
                                >
                                    {isKyc ? '已认证' : '未认证'}
                                </AppText>
                            </View>
                        </View>
                    ) : (
                        <View
                            className="flex flex-col flex-1"
                            style={[proportStyles.gap8]}
                            // style={{ backgroundColor: 'green', width: 30 }}
                        >
                            <View style={{ width: '65%' }}>
                                <AppText
                                    className="text-[--color-text] font-[600] leading-normal"
                                    style={styles.guestTitle}
                                    fontFamily="semibold"
                                >
                                    {t('stonks_welcome')} MSX
                                </AppText>
                            </View>
                            <View style={{ width: '65%' }}>
                                <AppText
                                    className="text-wrap  font-[400] text-[--color-text-weak] leading-normal"
                                    style={[
                                        proportStyles.fs14,
                                        proportStyles.lh16,
                                        { includeFontPadding: false },
                                    ]}
                                    fontFamily="regular"
                                >
                                    {t('stonks_brand_slogan').replace(/\n/g, '\n')}
                                </AppText>
                            </View>
                        </View>
                    )}

                    {isLogin && (
                        <View style={styles.profileArrow}>
                            <BackuconV2
                                size={proportionalScale(28)}
                                fill={colors.colorTextPrimary}
                            />
                        </View>
                    )}
                </Pressable>

                {!isLogin && (
                    <View
                        className="flex-row items-center justify-between w-full"
                        style={styles.authActions}
                    >
                        <AppButton
                            className="flex-1 rounded-full"
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName="font-semibold"
                            onPress={() => {
                                dispatch(setLoginOrRegister('register'))
                                navigation.navigate('Login')
                            }}
                            type="green"
                        >
                            {t('commonall_modal_btn_sign_in')}
                        </AppButton>
                        <AppButton
                            className="flex-1 rounded-full"
                            style={styles.authButton}
                            textStyle={styles.authButtonText}
                            textClassName="font-semibold"
                            onPress={() => {
                                dispatch(setLoginOrRegister('login'))
                                navigation.navigate('Login')
                            }}
                            type="darkgray"
                        >
                            {t('commonall_modal_btn_log_in')}
                        </AppButton>
                    </View>
                )}

                {/* 快捷入口 */}

                {getAvailableQuickEntries()}

                {/* Popular 区域 */}

                {getAvailablePopularEntries()}

                {/* 更多 */}

                {getAvailableMoreEntries()}

                {/* 帮助 */}

                {getAvailableHelpEntries()}

                <Pressable
                    className="flex-row items-center justify-between"
                    style={[
                        styles.aboutCard,
                        {
                            borderColor: colors.colorBorderLine,
                            backgroundColor:
                                theme === 'dark'
                                    ? 'rgba(255, 255, 255, 0.04)'
                                    : 'rgba(255, 255, 255, 1)',
                        },
                    ]}
                    onPress={() => navigation.navigate('About')}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={styles.aboutTitle}
                        fontFamily="semibold"
                    >
                        关于 MSX
                    </AppText>
                    <View className="flex-row items-center">
                        {hasNewVersion && <View style={styles.updateDot} />}
                        <AppText
                            className="text-[--color-text]"
                            style={styles.aboutValue}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {hasNewVersion ? '新版本更新' : `v${pkg.version}`}
                        </AppText>
                        <View style={styles.profileArrow}>
                            <BackuconV2
                                size={proportionalScale(20)}
                                fill={colors.colorTextPrimary}
                            />
                        </View>
                    </View>
                </Pressable>
            </ScrollView>

            {/*  */}
            <CardBindingPop
                open={bindCardPopVisible}
                presentKey={bindCardPresentKey}
                onClose={() => setBindCardPopVisible(false)}
                onConfirm={() => {
                    setBindCardPopVisible(false)
                    navigation.navigate('BottomTabs', { screen: 'Wallet' })
                    // navigateToWalletH5()
                }}
                content={t(bindcardcontent)}
            />
            <NotYetOpen
                open={notYetOpenSheet.visible}
                presentKey={notYetOpenSheet.presentKey}
                onClose={() => setNotYetOpenSheet((s) => ({ ...s, visible: false }))}
            />
        </View>
    )
}
