import React, { useState, useCallback, useMemo, useRef } from 'react'
import { Dimensions, Platform, StyleSheet, Pressable, View, useColorScheme } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { useFocusEffect } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { VStack } from '@/components/ui'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import BottomCard from '@/components/BottomCard'
import { languageList } from '@/assets/locales/language'
import {
    setLanguage,
    setTheme,
    setFollowTheSystem,
    setOneClickCloseConfirm,
    setPriceColorMode,
} from '@/store/slices/userslices'
import { jsTheme } from '@/theme/jstheme'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/hooks/useToast.jsx'
import { updateUserPreference } from '@/api/user-preference'
import {
    PRICE_COLOR_MODES,
    PRICE_COLOR_MODE_STORAGE_KEY,
    getPriceColorModeConfig,
} from '@/utils/priceColorMode'
import TouchableSwitch from '@/components/TouchableSwitch'
import useRefreshUserProfile from '@/hooks/useRefreshUserProfile'

import { moderateScale, moderateVerticalScale } from '@/utils/size-matters'
import { RightArrow3 } from '@/assets/icon'
import FavoriteCheck from '@/assets/icon/favorite/FavoriteCheck'
import BrandDarkIcon from '@/assets/icon/up-and-down-colors/BrandDarkIcon'
import darkNightBlackSelectNo from '@/assets/images/theme/dark_night/dark_night_black_select_no.png'
import darkNightBlackSelectYes from '@/assets/images/theme/dark_night/dark_night_black_select_yes.png'
import darkNightWhiteSelectNo from '@/assets/images/theme/dark_night/dark_night_white_select_no.png'
import darkNightWhiteSelectYes from '@/assets/images/theme/dark_night/dark_night_white_select_yes.png'

import lightColorBlackSelectNo from '@/assets/images/theme/light_color/light_color_black_select_no.png'
import lightColorBlackSelectYes from '@/assets/images/theme/light_color/light_color_black_select_yes.png'
import lightColorWhiteSelectNo from '@/assets/images/theme/light_color/light_color_white_select_no.png'
import lightColorWhiteSelectYes from '@/assets/images/theme/light_color/light_color_white_select_yes.png'

import systemColorBlackSelectNo from '@/assets/images/theme/system_color/system_color_black_select_no.png'
import systemColorBlackSelectYes from '@/assets/images/theme/system_color/system_color_black_select_yes.png'
import systemColorWhiteSelectNo from '@/assets/images/theme/system_color/system_color_white_select_no.png'
import systemColorWhiteSelectYes from '@/assets/images/theme/system_color/system_color_white_select_yes.png'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
const wait = (timeout) => new Promise((resolve) => setTimeout(resolve, timeout))
const { width } = Dimensions.get('window')
const adaptiveFont = (size) => {
    const scaled = moderateScale(size, 1.0)
    // 小屏限制放大幅度，大屏保留可读性提升
    if (width <= 360) return Math.min(size + 0.5, scaled)
    if (width <= 390) return Math.min(size + 1.0, scaled)
    return Math.max(size + 1.2, moderateScale(size, 1.2))
}

const SETTING_VALUE_FONT_SIZE = adaptiveFont(15)

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: proportionalVerticalScale(16),
        paddingTop: moderateVerticalScale(8, 0.9),
    },
    settingRow: {
        height: moderateVerticalScale(48, 1.0),
    },
    settingLabel: {
        fontSize: adaptiveFont(15),
    },
    settingValue: {
        fontSize: SETTING_VALUE_FONT_SIZE,
        lineHeight: Math.round(SETTING_VALUE_FONT_SIZE * 1.25),
        ...(Platform.OS === 'android' && {
            includeFontPadding: false,
            textAlignVertical: 'center',
        }),
    },
    rowRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: moderateScale(8, 0.9),
    },
    bottomCardContent: {
        // paddingHorizontal: moderateScale(20, 0.9),
        paddingTop: proportionalVerticalScale(4),
    },
    bottomCardTitle: {
        fontSize: adaptiveFont(16),
        marginBottom: moderateVerticalScale(32, 0.9),
    },
    languageRow: {
        height: moderateVerticalScale(48, 1.0),
    },
    languageText: {
        fontSize: adaptiveFont(15),
    },
    themeOption: {
        gap: moderateVerticalScale(20, 0.9),
    },
    themePreview: {
        width: moderateScale(80, 0.6),
        height: moderateVerticalScale(140, 0.6),
        borderRadius: moderateScale(10, 0.9),
    },
    themeText: {
        fontSize: adaptiveFont(15),
    },
    colorStyleRow: {
        borderWidth: 1,
        borderRadius: moderateScale(8, 0.9),
        paddingHorizontal: moderateScale(16, 0.9),
        paddingVertical: moderateScale(16, 0.9),
        marginBottom: moderateVerticalScale(20, 0.9),
    },
    colorStyleText: {
        fontSize: adaptiveFont(14),
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        paddingTop: proportionalVerticalScale(180),
    },
    switchSettingLabel: {
        flex: 1,
        paddingRight: moderateScale(12, 0.9),
    },
    switchWrap: {
        paddingRight: moderateScale(6, 0.9),
    },
})

export default function PreferenceSettings() {
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const { theme, userInfo, priceColorMode } = useSelector((state) => state.user)
    const language = useSelector((state) => state.user.language)
    const followTheSystem = useSelector((state) => state.user.followTheSystem)
    const oneClickCloseConfirm = useSelector((state) => {
        const preferenceValue = state.user.userInfo?.preference?.one_click_close
        if (preferenceValue === 0 || preferenceValue === 1) {
            return preferenceValue === 1
        }

        const cachedValue = state.user.oneClickCloseConfirm
        return typeof cachedValue === 'boolean' ? cachedValue : true
    })
    const refreshUserProfile = useRefreshUserProfile()

    const loadUserProfile = useCallback(async () => {
        try {
            await refreshUserProfile()
        } catch (error) {
            console.log('[PreferenceSettings] refresh profile failed:', error?.message || error)
        }
    }, [refreshUserProfile])

    useFocusEffect(
        useCallback(() => {
            loadUserProfile()
        }, [loadUserProfile]),
    )

    const systemColorScheme = useColorScheme()
    const activeColorScheme = followTheSystem === 'auto' ? systemColorScheme : theme
    const colors = jsTheme[activeColorScheme]
    console.log('[ 当前主题 ] >', systemColorScheme, followTheSystem, theme)
    const langCardRef = useRef(null)
    const themeCardRef = useRef(null)
    const colorStyleCardRef = useRef(null)
    const [loading, setLoading] = useState(false)
    const [activeSheet, setActiveSheet] = useState(null)
    const themeOptions = useMemo(
        () => [
            {
                id: 'auto',
                title: t('follow_the_system'),
                image: {
                    lightYes: systemColorWhiteSelectYes,
                    lightNo: systemColorWhiteSelectNo,
                    darkYes: systemColorBlackSelectYes,
                    darkNo: systemColorBlackSelectNo,
                },
            },
            {
                id: 'light',
                title: t('daytime_mode'),
                image: {
                    lightYes: lightColorWhiteSelectYes,
                    lightNo: lightColorWhiteSelectNo,
                    darkYes: lightColorBlackSelectYes,
                    darkNo: lightColorBlackSelectNo,
                },
            },
            {
                id: 'dark',
                title: t('night_mode'),
                image: {
                    lightYes: darkNightWhiteSelectYes,
                    lightNo: darkNightWhiteSelectNo,
                    darkYes: darkNightBlackSelectYes,
                    darkNo: darkNightBlackSelectNo,
                },
            },
        ],
        [t],
    )

    const themeDisplayLabel = useMemo(() => {
        const opt = themeOptions.find((o) => o.id === followTheSystem)
        return opt?.title ?? t('follow_the_system')
    }, [followTheSystem, themeOptions, t])

    const currentPriceColorMode = Number(userInfo?.preference?.price_color_mode || priceColorMode)
    const activePriceColorConfig = getPriceColorModeConfig(currentPriceColorMode, activeColorScheme)
    const colorStyleDisplayLabel = t(activePriceColorConfig.labelKey, {
        defaultValue: activePriceColorConfig.fallbackLabel,
    })

    const changeLanguageHandler = useCallback(
        async (item) => {
            setLoading(true)
            try {
                await wait(500)
                await i18n.changeLanguage(item.id)
                dispatch(setLanguage(item))
                await AsyncStorage.setItem('language', JSON.stringify(item))
                langCardRef.current?.close()
            } catch (error) {
                toast.show({
                    message: 'Failed to change language. Please try again.',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                console.error('Language change error:', error)
            } finally {
                setLoading(false)
            }
        },
        [dispatch, i18n, toast],
    )

    const changeThemeHandler = useCallback(
        async (item) => {
            setLoading(true)
            try {
                await wait(500)
                dispatch(setFollowTheSystem(item.id))
                if (item.id !== 'auto') {
                    if (item.id === theme) {
                        themeCardRef.current?.close()
                        return
                    }
                    dispatch(setTheme(item.id))
                }
                themeCardRef.current?.close()
            } catch (error) {
                toast.show({
                    message: 'Failed to change theme. Please try again.',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                console.error('Theme change error:', error)
            } finally {
                setLoading(false)
            }
        },
        [dispatch, theme, toast],
    )

    const changePriceColorModeHandler = useCallback(
        async (item) => {
            if (item.id === activePriceColorConfig.id) {
                colorStyleCardRef.current?.close()
                return
            }

            setLoading(true)
            try {
                await updateUserPreference({ price_color_mode: item.id })
                dispatch(setPriceColorMode(item.id))
                await AsyncStorage.setItem(PRICE_COLOR_MODE_STORAGE_KEY, JSON.stringify(item))
                colorStyleCardRef.current?.close()
            } catch (error) {
                toast.show({
                    message: 'Failed to change color style. Please try again.',
                    type: 'error',
                    duration: 2000,
                    position: 'top',
                    offset: -20,
                })
                console.error('Price color mode change error:', error)
            } finally {
                setLoading(false)
            }
        },
        [activePriceColorConfig.id, dispatch, toast],
    )
    const openLanguageSheet = useCallback(() => {
        if (activeSheet) return
        langCardRef.current?.open()
    }, [activeSheet])

    const openThemeSheet = useCallback(() => {
        if (activeSheet) return
        themeCardRef.current?.open()
    }, [activeSheet])

    const openColorStyleSheet = useCallback(() => {
        if (activeSheet) return
        colorStyleCardRef.current?.open()
    }, [activeSheet])
    const toggleOneClickCloseConfirm = useCallback(async () => {
        setLoading(true)
        try {
            const res = await updateUserPreference({
                one_click_close: userInfo?.preference?.one_click_close == 1 ? 0 : 1,
            })
            if (res.extra.code == 0) {
                await refreshUserProfile()
            } else {
                toast.show({
                    message: 'Failed to update preference. Please try again.',
                    type: 'error',
                })
            }
        } catch (error) {
            toast.show({
                message: 'Failed to update preference. Please try again.',
                type: 'error',
            })
            console.error('One click close preference change error:', error)
        } finally {
            setLoading(false)
        }
    }, [dispatch, toast])

    const toggleContractAlert = useCallback(async () => {
        setLoading(true)
        try {
            const res = await updateUserPreference({
                contract_alert: userInfo?.preference?.contract_alert !== 0 ? 0 : 1,
            })
            if (res.extra.code == 0) {
                await refreshUserProfile()
            } else {
                toast.show({
                    message: 'Failed to update preference. Please try again.',
                    type: 'error',
                })
            }
        } catch (error) {
            toast.show({
                message: 'Failed to update preference. Please try again.',
                type: 'error',
            })
            console.error('Contract alert preference change error:', error)
        } finally {
            setLoading(false)
        }
    }, [dispatch, toast])

    const toggleSpotAlert = useCallback(async () => {
        setLoading(true)
        try {
            const res = await updateUserPreference({
                spot_alert: userInfo?.preference?.spot_alert !== 0 ? 0 : 1,
            })
            if (res.extra.code == 0) {
                await refreshUserProfile()
            } else {
                toast.show({
                    message: 'Failed to update preference. Please try again.',
                    type: 'error',
                })
            }
        } catch (error) {
            toast.show({
                message: 'Failed to update preference. Please try again.',
                type: 'error',
            })
            console.error('Spot alert preference change error:', error)
        } finally {
            setLoading(false)
        }
    }, [dispatch, toast])

    const settingsRows = useMemo(
        () => [
            {
                key: 'language',
                label: t('commonall_title_tab_language'),
                value: language?.title ?? '',
                onPress: openLanguageSheet,
            },
            {
                key: 'theme',
                label: t('account_asset_theme'),
                value: themeDisplayLabel,
                onPress: openThemeSheet,
            },
            {
                key: 'colorStyle',
                label: t('account_asset_price_color_style', { defaultValue: '色彩风格' }),
                value: colorStyleDisplayLabel,
                onPress: openColorStyleSheet,
            },
        ],
        [
            t,
            language?.title,
            themeDisplayLabel,
            colorStyleDisplayLabel,
            openLanguageSheet,
            openThemeSheet,
            openColorStyleSheet,
        ],
    )

    return (
        <View className="flex-1 bg-[--color-bg]" style={{ paddingBottom: insets.bottom }}>
            <VStack className="flex-1" style={styles.content}>
                {settingsRows.map((item) => (
                    <Pressable
                        key={item.key}
                        activeOpacity={0.8}
                        className="flex flex-row items-center justify-between"
                        style={styles.settingRow}
                        onPress={item.onPress}
                        disabled={loading || activeSheet !== null}
                    >
                        <AppText
                            className="text-[--color-text]"
                            style={styles.settingLabel}
                            fontFamily="medium"
                        >
                            {item.label}
                        </AppText>

                        <View style={styles.rowRight}>
                            <AppText className="text-[--color-text]" numberOfLines={1}>
                                {item.value}
                            </AppText>
                            <RightArrow3 size={16} fill={colors.colorTextSubtleWeak} />
                        </View>
                    </Pressable>
                ))}

                <Pressable
                    className="flex flex-row items-center justify-between"
                    style={styles.settingRow}
                    disabled={loading}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={[styles.settingLabel, styles.switchSettingLabel]}
                        fontFamily="medium"
                    >
                        {t('account_asset_one_click_close_confirm')}
                    </AppText>
                    <View style={styles.switchWrap}>
                        <TouchableSwitch
                             containerWidth={36}
                            containerHeight={20}
                            toggleWidth={16}
                            toggleHeight={16}
                            travelDistance={18}
                            activeColor={jsTheme[activeColorScheme].colorTextGreenDeep}
                            toggleColor={activeColorScheme === 'light' ? '#FFFFFF' : (userInfo?.preference?.one_click_close == 1 ? '#000000' : '#FFFFFF')}
                            containerColor={jsTheme[activeColorScheme].colorBackgroundPrimary300}
                            isChecked={userInfo?.preference?.one_click_close == 1}
                            onToggle={toggleOneClickCloseConfirm}
                            disabled={loading}
                        ></TouchableSwitch>
                    </View>
                </Pressable>

                <Pressable
                    className="flex flex-row items-center justify-between"
                    style={styles.settingRow}
                    disabled={loading}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={[styles.settingLabel, styles.switchSettingLabel]}
                        fontFamily="medium"
                    >
                        {t('account_asset_contract_open_confirm', {
                            defaultValue: '合约开仓二次确认',
                        })}
                    </AppText>
                    <View style={styles.switchWrap}>
                        <TouchableSwitch
                            containerWidth={36}
                            containerHeight={20}
                            toggleWidth={16}
                            toggleHeight={16}
                            travelDistance={18}
                            toggleColor={activeColorScheme === 'light' ? '#FFFFFF' : (userInfo?.preference?.contract_alert === 1 ? '#000000' : '#FFFFFF')}
                            containerColor={jsTheme[activeColorScheme].colorBackgroundPrimary300}
                            activeColor={jsTheme[activeColorScheme].colorTextGreenDeep}
                            isChecked={userInfo?.preference?.contract_alert === 1}
                            onToggle={toggleContractAlert}
                            disabled={loading}
                        ></TouchableSwitch>
                    </View>
                </Pressable>

                {/* <Pressable
                    className="flex flex-row items-center justify-between"
                    style={styles.settingRow}
                    disabled={loading}
                >
                    <AppText
                        className="text-[--color-text]"
                        style={[styles.settingLabel, styles.switchSettingLabel]}
                        fontFamily="medium"
                    >
                        {t('account_asset_spot_open_confirm', { defaultValue: '现货开仓二次确认' })}
                    </AppText>
                    <View style={styles.switchWrap}>
                        <TouchableSwitch
                            containerWidth={50}
                            containerHeight={20}
                            toggleWidth={26}
                            toggleHeight={18}
                            travelDistance={22}
                            toggleColor={jsTheme[activeColorScheme].bgColor}
                            containerColor={jsTheme[activeColorScheme].colorBackgroundPrimary300}
                            activeColor={jsTheme[activeColorScheme].colorTextGreenDeep}
                            isChecked={userInfo?.preference?.spot_alert === 1}
                            onToggle={toggleSpotAlert}
                            disabled={loading}
                        ></TouchableSwitch>
                    </View>
                </Pressable> */}
            </VStack>

            <BottomCard
                ref={langCardRef}
                handleChanges={(isOpen) => {
                    setActiveSheet((prev) =>
                        isOpen ? 'language' : prev === 'language' ? null : prev,
                    )
                }}
            >
                <View style={styles.bottomCardContent}>
                    <AppText
                        className="font-[500] leading-normal text-center text-[--color-text]"
                        style={styles.bottomCardTitle}
                        fontFamily="medium"
                    >
                        {t('account_asset_select_language')}
                    </AppText>
                    <VStack className="gap-[0]">
                        {languageList.map((item) => (
                            <Pressable
                                key={item.id}
                                className="flex flex-row items-center justify-between"
                                style={styles.languageRow}
                                onPress={() => changeLanguageHandler(item)}
                                disabled={loading}
                            >
                                <AppText
                                    className={`font-[400] leading-normal ${language?.id === item.id ? 'text-[--color-text]' : 'text-[--color-text-weak]'}`}
                                    style={styles.languageText}
                                    fontFamily="regular"
                                >
                                    {item.title}
                                </AppText>

                                {language?.id === item.id && (
                                    <FavoriteCheck size={proportionalScale(16)} />
                                )}
                            </Pressable>
                        ))}
                    </VStack>
                </View>
            </BottomCard>

            <BottomCard
                ref={themeCardRef}
                handleChanges={(isOpen) => {
                    setActiveSheet((prev) => (isOpen ? 'theme' : prev === 'theme' ? null : prev))
                }}
            >
                <View style={styles.bottomCardContent}>
                    <AppText
                        className="font-[500] leading-normal text-center text-[--color-text]"
                        style={styles.bottomCardTitle}
                        fontFamily="medium"
                    >
                        {t('account_asset_select_theme')}
                    </AppText>
                    <VStack
                        className="flex flex-row justify-between"
                        // style={{ backgroundColor: 'red' }}
                    >
                        {themeOptions.map((item) => (
                            <Pressable
                                key={item.id}
                                className="flex flex-col items-center"
                                style={styles.themeOption}
                                onPress={() => changeThemeHandler(item)}
                                disabled={loading}
                            >
                                <Image
                                    source={
                                        followTheSystem === item.id
                                            ? activeColorScheme === 'light'
                                                ? item.image.lightYes
                                                : item.image.darkYes
                                            : activeColorScheme === 'light'
                                              ? item.image.lightNo
                                              : item.image.darkNo
                                    }
                                    style={{ width: 80, height: 140 }}
                                />
                                <AppText
                                    className={`font-[500] ${followTheSystem === item.id ? 'text-[--color-text]' : 'text-[--color-text-weak]'}`}
                                    style={styles.themeText}
                                    fontFamily="medium"
                                >
                                    {item.title}
                                </AppText>
                            </Pressable>
                        ))}
                    </VStack>
                </View>
            </BottomCard>

            <BottomCard
                ref={colorStyleCardRef}
                handleChanges={(isOpen) => {
                    setActiveSheet((prev) =>
                        isOpen ? 'colorStyle' : prev === 'colorStyle' ? null : prev,
                    )
                }}
            >
                <View style={styles.bottomCardContent}>
                    <AppText
                        className="font-[500] leading-normal text-center text-[--color-text]"
                        style={styles.bottomCardTitle}
                        fontFamily="medium"
                    >
                        {t('account_asset_price_color_style', { defaultValue: '色彩风格' })}
                    </AppText>
                    <VStack>
                        {PRICE_COLOR_MODES.map((item) => {
                            const selected = activePriceColorConfig.id === item.id
                            const previewConfig = getPriceColorModeConfig(
                                item.id,
                                activeColorScheme,
                            )
                            return (
                                <Pressable
                                    key={item.id}
                                    className="flex flex-row items-center justify-between"
                                    style={[
                                        styles.colorStyleRow,
                                        {
                                            borderColor: selected
                                                ? colors.colorText
                                                : colors.colorBorderLine,
                                        },
                                    ]}
                                    onPress={() => changePriceColorModeHandler(item)}
                                    disabled={loading}
                                >
                                    <AppText
                                        className="text-[--color-text]"
                                        style={styles.colorStyleText}
                                    >
                                        {t(item.labelKey, { defaultValue: item.fallbackLabel })}
                                    </AppText>
                                    <BrandDarkIcon
                                        downColor={previewConfig.upColor}
                                        upColor={previewConfig.downColor}
                                    />
                                </Pressable>
                            )
                        })}
                    </VStack>
                </View>
            </BottomCard>

            {loading && (
                <View pointerEvents="none" style={styles.loadingOverlay}>
                    <Spinner size="large" color="grey" />
                </View>
            )}
        </View>
    )
}
