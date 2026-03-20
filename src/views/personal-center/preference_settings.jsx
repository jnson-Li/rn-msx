import React, { useState, useCallback, useMemo, useRef } from 'react'
import { Text, TouchableOpacity, View, useColorScheme } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import BottomCard from '@/components/BottomCard'
import { languageList } from '@/assets/locales/language'
import { setLanguage, setTheme, setFollowTheSystem } from '@/store/slices/userslices'
import { jsTheme } from '@/theme/jstheme'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/hooks/useToast.jsx'
import { useRequireLogin } from '@/hooks/useRequireLogin'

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

const wait = (timeout) => new Promise((resolve) => setTimeout(resolve, timeout))

export default function PreferenceSettings() {
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const { t, i18n } = useTranslation()
    const toast = useToast()
    const theme = useSelector((state) => state.user.theme)
    const language = useSelector((state) => state.user.language)
    const followTheSystem = useSelector((state) => state.user.followTheSystem)
    const systemColorScheme = useColorScheme() ?? 'light'
    const { requireLogin } = useRequireLogin()

    const activeColorScheme = followTheSystem === 'auto' ? systemColorScheme : theme
    const colors = jsTheme[theme]

    const langCardRef = useRef(null)
    const themeCardRef = useRef(null)
    const [loading, setLoading] = useState(false)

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
    const handleFollow = async () => {
        requireLogin(
            async () => {
                themeCardRef.current?.open()
            },
            { stack: 'PreferenceSettings' },
        )
    }
    const settingsRows = useMemo(
        () => [
            {
                key: 'language',
                label: t('commonall_title_tab_language'),
                value: language?.title ?? '',
                onPress: () => langCardRef.current?.open(),
            },
            {
                key: 'theme',
                label: t('account_asset_theme'),
                value: themeDisplayLabel,
                onPress: () => handleFollow(),
            },
        ],
        [t, language?.title, themeDisplayLabel],
    )

    return (
        <View className="flex-1 bg-[--color-bg]" style={{ paddingBottom: insets.bottom }}>
            <VStack className="flex-1 px-5 pt-2">
                {settingsRows.map((item) => (
                    <TouchableOpacity
                        key={item.key}
                        activeOpacity={0.8}
                        className="flex h-[44px] flex-row items-center justify-between"
                        onPress={item.onPress}
                    >
                        <Text
                            className="text-[14px] font-[500] leading-normal"
                            style={{ color: colors.colorText }}
                        >
                            {item.label}
                        </Text>
                        <View className="flex flex-row items-center gap-[3px]">
                            <Text
                                className="text-[14px] font-[500] leading-normal"
                                style={{ color: colors.colorTextWeak }}
                                numberOfLines={1}
                            >
                                {item.value}
                            </Text>
                            <Icon size={16} className="text-[--color-text-weak]" icon="&#xe657;" />
                        </View>
                    </TouchableOpacity>
                ))}
            </VStack>

            <BottomCard ref={langCardRef} snapPoints={['50%']}>
                <View className="px-5 pt-2">
                    <Text className="text-[16px] font-[500] leading-normal text-center text-[--color-text] mb-[32px]">
                        {t('account_asset_select_language')}
                    </Text>
                    <VStack className="gap-[0]">
                        {languageList.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                className="flex flex-row items-center justify-between h-[44px]"
                                onPress={() => changeLanguageHandler(item)}
                                disabled={loading}
                            >
                                <Text
                                    className={`text-[14px] font-[400] leading-normal ${language?.id === item.id ? 'text-[--color-text]' : 'text-[--color-text-weak]'}`}
                                >
                                    {item.title}
                                </Text>

                                {language?.id === item.id && (
                                    <Icon
                                        size={18}
                                        className="text-[--color-icon]"
                                        icon="&#xe65c;"
                                    />
                                )}
                            </TouchableOpacity>
                        ))}
                    </VStack>
                </View>
            </BottomCard>

            <BottomCard ref={themeCardRef} snapPoints={['40%']}>
                <View className="px-5 pt-2">
                    <Text className="text-[16px] font-[500] leading-normal text-center text-[--color-text] mb-[32px]">
                        {t('account_asset_select_theme')}
                    </Text>
                    <VStack className="flex flex-row items-center justify-between">
                        {themeOptions.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                className="flex flex-col w-1/3 items-center gap-[20px]"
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
                                    className="rounded-[8px]"
                                />
                                <Text
                                    className={`text-[14px] font-[500] ${followTheSystem === item.id ? 'text-[--color-text]' : 'text-[--color-text-weak]'}`}
                                >
                                    {item.title}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </VStack>
                </View>
            </BottomCard>

            {loading && <Spinner size="large" color="grey" className="absolute top-1/3 left-1/2" />}
        </View>
    )
}
