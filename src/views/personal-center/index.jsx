import React, { useCallback, useMemo, useState, useRef, useEffect, useLayoutEffect } from 'react'
import { View, ScrollView, StyleSheet, Dimensions, Pressable } from 'react-native'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { jsTheme } from '@/theme/jstheme'
import { obfuscateEmail } from '@/utils/utils'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { setLoginOrRegister } from '@/store/slices/userslices'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import { getUserType } from '@/api/auth'
import { xcardRechargeRate } from '@/api/xcard'
import { getUserCenterConfig } from '@/api/user-center'
import { setUserCenterCategories } from '@/store/slices/user-center-slice'
import pkg from '../../../package.json'
import AppButton from '@/components/AppButton'
import AppText from '@/components/AppText'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import BackuconV2 from '@/assets/icon/BackuconV2' // 个人中心返回
import HomeService from '@/assets/icon/HomeService'
import { useToast } from '@/hooks/useToast.jsx'
import { PreferenceSettingIcon } from '@/assets/icon'
import SwitchAccountIcon from '@/assets/icon/SwitchAccountIcon'
import NotYetOpen from '@/components/NotYetOpen'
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
    RechargeRecordIcon,
    WithdrawalRecordIcon,
    TransferRecordIcon,
    GlobalRemitIcon,
    CheckVersionIcon,
    WalletIcon,
    CopyIcon,
    CalendarIcon,
    CardIcon,
} from '@/assets/icon'
import Icon from '@/components/Icon'
import CardBindingPop from '@/views/accont/components/CardBindingPop'
import { useWalletH5Access } from '@/hooks/useWalletH5Access'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import { showCustomerService } from '@/utils/intercom'
import { openBannerLink } from '@/utils/bannerLink'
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
        marginTop: moderateVerticalScale(6, 0.9),
    },
    kycBadgeText: {
        fontSize: adaptiveFont(12),
        lineHeight: adaptiveFont(16),
    },
    profileArrow: {
        marginLeft: moderateScale(12, 0.9),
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
    gridIcon: {
        width: moderateScale(24, 0.9),
        height: moderateScale(24, 0.9),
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
        borderRadius: moderateScale(10, 0.9),
        borderWidth: 1,
        paddingHorizontal: moderateScale(20, 0.9),
        paddingVertical: moderateVerticalScale(14, 0.9),
        marginTop: moderateVerticalScale(20, 0.9),
        marginBottom: moderateVerticalScale(24, 0.9),
    },
    aboutTitle: {
        fontSize: adaptiveFont(16),
        lineHeight: adaptiveFont(22),
        fontWeight: '500',
    },
    aboutValue: {
        fontSize: adaptiveFont(14),
        lineHeight: adaptiveFont(20),
    },
    updateDot: {
        width: moderateScale(6, 0.9),
        height: moderateScale(6, 0.9),
        borderRadius: moderateScale(3, 0.9),
        backgroundColor: '#EB4D55',
        marginRight: moderateScale(8, 0.9),
    },
})

const normalizeRouteName = (value) => String(value || '').trim()

const normalizeRouteKey = (value) => normalizeRouteName(value).toLowerCase()

const getEntryKey = (entry, categoryCode, index) =>
    `${categoryCode || 'user-center-category'}-${normalizeRouteName(entry?.jump_url) || index}-${index}`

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
    {
        key: 'card',
        label: '卡券中心',
        labelKey: 'personal_center_card_center',
        icon: <CardIcon size={22} />,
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
    {
        key: 'check',
        label: '检查更新',
        labelKey: 'stonks_about_us',
        icon: <CheckVersionIcon size={22} />,
        needLogin: false,
    },
]
export default function PersonalCenter({ navigation }) {
    const dispatch = useDispatch()
    const insets = useSafeAreaInsets()
    const { t, i18n } = useTranslation()
    const userInfo = useSelector((state) => state.user.userInfo)
    const theme = useSelector((state) => state.user.theme)
    const isLogin = useSelector((state) => state.user.isLoggedIn)
    const userCenterCacheKey = useMemo(
        () => `${i18n.language}:${isLogin ? (userInfo?.id ?? '') : 'guest'}`,
        [i18n.language, isLogin, userInfo?.id],
    )
    const userCenterConfig = useSelector(
        (state) => state.userCenter.configByLanguage[userCenterCacheKey],
    )
    const userCenterCategories = userCenterConfig?.categories || []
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
    const toast = useToast()
    const { requireLogin } = useRequireLogin()
    const [appVersionInfo, setAppVersionInfo] = useState(null)
    const hasNewVersion = hasNewAppVersion(appVersionInfo?.latestVersion, pkg.version)
    const displayName =
        userInfo?.preference?.nickname || obfuscateEmail(userInfo?.email || '') || 'MSX'
    // 未登录时强制默认头像，避免登出后残留 userInfo 仍展示旧头像
    const avatarSource =
        isLogin && userInfo?.preference?.avatar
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
                    <Pressable onPress={() => navigation.navigate('SwitchAccount')}>
                        <SwitchAccountIcon size={proportionalScale(24)} />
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
        if (userCenterConfig) return
        // 已登录但 userInfo 尚未就绪时，避免用空 key 缓存错误菜单
        if (isLogin && !userInfo?.id) return

        getUserCenterConfig()
            .then((res) => {
                const categories = Array.isArray(res?.data?.categories) ? res.data.categories : []
                dispatch(
                    setUserCenterCategories({
                        cacheKey: userCenterCacheKey,
                        categories,
                    }),
                )
            })
            .catch((err) => {
                console.log('[PersonalCenterConfig] failed:', err?.message || err)
            })
    }, [dispatch, isLogin, userCenterCacheKey, userCenterConfig, userInfo?.id])

    useEffect(() => {
        if (!isFocused || !userInfo?.email) return

        let disposed = false

        getUserType({ email: userInfo?.email })
            .then((res) => {
                if (disposed) return
                setUserType(res.data?.userType) //res.data?.userType
            })
            .catch((err) => {
                if (disposed) return
                console.log('获取用户来源失败', err)
            })
        xcardRechargeRate().then((res) => {
            if (disposed) return
            isUserRechageRef.current = res.data?.hasBindCard
        })

        return () => {
            disposed = true
        }
    }, [isFocused, userInfo?.email])

    const openTarget = useCallback(
        async (url, title) => {
            const parsed = await openBannerLink({
                linkUrl: url,
                navigation,
                title: title || '',
            })

            if (parsed.type === 'unknown' || parsed.type === 'invalid') {
                console.warn('[PersonalCenter] unsupported entry link:', url)
            }
            return parsed
        },
        [navigation],
    )
    const handleConfiguredEntryPress = useCallback(
        async (item) => {
            const jumpUrl = normalizeRouteName(item?.jump_url)
            const routeKey = normalizeRouteKey(jumpUrl)
            if (!jumpUrl) return
            const parsed = await openTarget(jumpUrl, item?.title || '')
            if (parsed?.type === 'web' || parsed?.type === 'app' || parsed?.type === 'invalid') {
                return
            }

            // if (jumpType === 1 || (jumpType === 3 && /^https?:\/\//i.test(jumpUrl))) {
            //     navigation.navigate('ExternalWebPage', {
            //         webUrl: jumpUrl,
            //         title: item?.title || '',
            //     })
            //     return
            // }
            // if (/^https?:\/\//i.test(jumpUrl)) {
            //     navigation?.navigate?.('WebActivityPage', {
            //         title: item?.title || '',
            //         webUrl: jumpUrl,
            //     })
            //     return
            // }

            switch (routeKey) {
                case 'recharge':
                case 'selectassetscreen_receive':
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
                case 'withdraw':
                case 'selectassetscreen_send':
                    navigation.navigate('SelectAssetScreen', {
                        type: 'send',
                    })
                    break
                case 'campaign':
                case 'transfer':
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
                case 'transferrecord':
                case 'globaltransfer':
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
                case 'rwa':
                    navigation.navigate('BottomTabs', {
                        screen: 'ContractPage',
                        params: {
                            mode: 'spot',
                            symbol: 'NVDA',
                        },
                    })
                    break
                case 'rwacontract':
                case 'rwa_contract':
                    navigation.navigate('BottomTabs', {
                        screen: 'ContractPage',
                        params: {
                            mode: 'rwaContract',
                            symbol: 'AAPL',
                        },
                    })
                    break
                case 'bbcontract':
                case 'spotcontract':
                case 'crypto_contract':
                    navigation.navigate('BottomTabs', {
                        screen: 'ContractPage',
                        params: {
                            mode: 'cryptoContract',
                            symbol: 'SOLUSDT',
                        },
                    })
                    break
                case 'announcement':
                    navigation.navigate('Announcement')
                    break
                case 'welfare':
                    setNotYetOpenSheet((s) => ({
                        visible: true,
                        presentKey: s.presentKey + 1,
                    }))
                    break
                case 'maipoint':
                case 'news':
                    navigation.navigate('News')
                    break
                case 'security':
                case 'safetycenter':
                    navigation.navigate('SafetyCenter')
                    break
                case 'online':
                case 'customerservice':
                case 'customer_service':
                    showCustomerService()
                    break
                case 'preference':
                case 'preferencesettings':
                    navigation.navigate('PreferenceSettings')
                    break
                case 'check':
                case 'about':
                    navigation.navigate('About')
                    break
                case 'card':
                    navigation.navigate('CardCenter')
                    break
                case 'invite':
                    navigation.navigate('Invite')
                    break
                default:
                    navigation.navigate(jumpUrl)
            }
        },
        [navigation, openTarget, userType],
    )

    const availableUserCenterCategories = useMemo(
        () =>
            userCenterCategories
                .map((category) => ({
                    ...category,
                    entries: Array.isArray(category?.entries)
                        ? category.entries.filter(
                              (entry) => isLogin || Number(entry?.need_login) !== 1,
                          )
                        : [],
                }))
                .filter((category) => category.entries.length > 0),
        [isLogin, userCenterCategories],
    )

    const renderGridItem = (item, categoryCode, index) => {
        const iconUri = theme === 'dark' ? item?.icon_night || item?.icon_day : item?.icon_day

        return (
            <Pressable
                key={getEntryKey(item, categoryCode, index)}
                activeOpacity={0.8}
                style={styles.gridItem}
                className="items-center w-1/4"
                onPress={() => handleConfiguredEntryPress(item)}
            >
                <View className="items-center justify-center " style={styles.gridIconWrap}>
                    {iconUri ? (
                        <Image
                            source={{ uri: iconUri }}
                            style={styles.gridIcon}
                            contentFit="contain"
                            cachePolicy="memory-disk"
                        />
                    ) : (
                        <View style={styles.gridIcon} />
                    )}
                </View>
                <AppText
                    className="font-[400] leading-normal text-center text-[--color-text]"
                    style={[styles.gridText, { color: colors.colorText }]}
                    fontFamily="regular"
                >
                    {item?.title || ''}
                </AppText>
            </Pressable>
        )
    }

    const renderUserCenterCategory = (category) => (
        <View key={category?.code} style={styles.section}>
            <AppText
                className="font-medium leading-normal"
                style={[styles.sectionTitle, { color: colors.colorTextPrimary }]}
                fontFamily="medium"
            >
                {category?.name || ''}
            </AppText>
            <View className="flex-row flex-wrap">
                {category.entries.map((item, index) => renderGridItem(item, category?.code, index))}
            </View>
        </View>
    )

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
                    <Image
                        key={
                            isLogin
                                ? `${userInfo?.preference?.avatar}-${String(userInfo?.preference?.ut)}`
                                : `guest-${theme}`
                        }
                        source={avatarSource}
                        style={styles.avatar}
                        cachePolicy="none"
                    />

                    {isLogin ? (
                        <View className="flex-col flex-1">
                            <AppText
                                className="font-[600] leading-normal"
                                style={[styles.userName, { color: colors.colorTextPrimary }]}
                                numberOfLines={1}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {displayName}
                            </AppText>
                            <View
                                className="flex-row items-center gap-[4px]"
                                // onPress={() => handleCopyUid(userInfo.id)}
                            >
                                <AppText
                                    className="font-[400]  text-[--color-text-weak]"
                                    style={[proportStyles.fs14]}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    UID: {userInfo.id}
                                </AppText>
                                {/* <View>
                                    <CopyIcon size={20} />
                                </View> */}
                            </View>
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
                                    {isKyc ? t('verified') : t('unverified')}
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
                            <Icon
                                size={proportionalScale(30)}
                                className="text-[--color-text-subtle-weak]"
                                icon="&#xe657;"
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

                {availableUserCenterCategories.map(renderUserCenterCategory)}
            </ScrollView>

            <Pressable
                className="flex-row items-center justify-between"
                style={[
                    styles.aboutCard,
                    {
                        borderColor: colors.colorBorderLine,
                    },
                ]}
                onPress={() => navigation.navigate('About')}
            >
                <AppText
                    className="text-[--color-text]"
                    style={styles.aboutTitle}
                    fontFamily="medium"
                >
                    {t('personal_center_about_msx')}
                </AppText>
                <View className="flex-row items-center">
                    {hasNewVersion && <View style={styles.updateDot} />}
                    <AppText
                        className="text-[--color-text]"
                        style={styles.aboutValue}
                        useFontForAllLanguages
                    >
                        {hasNewVersion
                            ? t('personal_center_new_version_update')
                            : `v${pkg.version}`}
                    </AppText>
                    <Icon
                        size={proportionalScale(20)}
                        className="text-[--color-text-weak]"
                        style={{ marginLeft: proportionalScale(8) }}
                        icon="&#xe657;"
                    />
                </View>
            </Pressable>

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
