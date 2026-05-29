import {
    RefreshControl,
    ScrollView,
    StyleSheet,
    Pressable,
    View,
    Keyboard,
    Platform,
} from 'react-native'
import { useState, useEffect } from 'react'
import { Image } from 'expo-image'
import { useNavigation } from '@react-navigation/core'
import AsyncStorage from '@react-native-async-storage/async-storage'
import HomeHead from './components/HomeHead'
import HomeSwiper from './components/HomeSwiper'
import { useRemountRefresh } from '@/hooks/useRemountRefresh'
import HomeScreenMarketBlock from './components/HomeScreenMarketBlock'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'
import avatarLight from '@/assets/images/homeImgs/avatar.png'
import avatarDark from '@/assets/images/homeImgs/avatar_dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { showCustomerService } from '@/utils/intercom'
import HomeService from '@/assets/icon/HomeService'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'
import SearchPanel from '@/components/search/SearchPanel'
import { getSearchHint } from '@/api/search'
import SearchIcon from '@/assets/icon/search/SearchIcon'
import EasUpdateBootstrap from '@/components/EasUpdateBootstrap'
import GlobalIpRestrictionGuard from '@/components/GlobalIpRestrictionGuard'
import { useIsFocused } from '@react-navigation/native'
import { checkAppVersion } from '@/api/app-version'
import AppVersionUpdateModal from '@/components/AppVersionUpdateModal'
import {
    APP_VERSION_CHECK_CACHE_KEY,
    APP_VERSION_MODAL_LAST_SHOWN_KEY,
    getTodayKey,
} from '@/utils/appVersion'

const APP_VERSION_CHECK_TIMEOUT_MS = 3000

const styles = StyleSheet.create({
    page: {
        flex: 1,
    },
    header: {
        height: proportionalVerticalScale(52),
        gap: proportionalScale(12),
        marginHorizontal: proportionalScale(16),
    },
    avatarButton: {
        borderRadius: proportionalScale(999),
        minWidth: proportionalScale(32),
        minHeight: proportionalScale(32),
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatar: {
        width: proportionalScale(30),
        height: proportionalScale(30),
    },
    appVersionCheckBlocker: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 1000,
        elevation: 1000,
        backgroundColor: 'transparent',
    },
})

export default function HomePage() {
    const navigation = useNavigation()
    const { refreshKey, refreshControlProps } = useRemountRefresh()
    const { theme } = useSelector((state) => state.user)
    const { t, i18n } = useTranslation()
    const [searchVisible, setSearchVisible] = useState(false)
    const [hintText, setHintText] = useState('')
    const [appVersionInfo, setAppVersionInfo] = useState(null)
    const [appVersionModalVisible, setAppVersionModalVisible] = useState(false)
    const [appVersionChecking, setAppVersionChecking] = useState(Platform.OS === 'android')
    const isFocused = useIsFocused()

    useEffect(() => {
        getSearchHint()
            .then((res) => {
                const item = res?.data
                if (item?.content) {
                    const prefix = item.is_hot === 1 ? '🔥 ' : ''
                    setHintText(`${prefix}${item.content}`)
                }
            })
            .catch(() => {})
    }, [i18n.language])

    useEffect(() => {
        let disposed = false
        const closeCheckingOverlay = () => {
            setAppVersionChecking(false)
        }
        const timeoutId = setTimeout(closeCheckingOverlay, APP_VERSION_CHECK_TIMEOUT_MS)

        const loadAppVersion = async () => {
            try {
                const res = await checkAppVersion()
                console.log('[AppVersionCheck] >', res)
                const versionInfo = res?.data
                await AsyncStorage.setItem(
                    APP_VERSION_CHECK_CACHE_KEY,
                    JSON.stringify(versionInfo || null),
                )

                if (disposed || !versionInfo?.hasNewVersion) return

                if (versionInfo.forceUpgrade) {
                    setAppVersionInfo(versionInfo)
                    setAppVersionModalVisible(true)
                    return
                }

                const today = getTodayKey()
                const lastShownDay = await AsyncStorage.getItem(APP_VERSION_MODAL_LAST_SHOWN_KEY)

                if (disposed || lastShownDay === today) return

                await AsyncStorage.setItem(APP_VERSION_MODAL_LAST_SHOWN_KEY, today)

                if (disposed) return

                setAppVersionInfo(versionInfo)
                setAppVersionModalVisible(true)
            } catch (error) {
                console.log('[AppVersionCheck] failed:', error?.message || error)
                await AsyncStorage.removeItem(APP_VERSION_CHECK_CACHE_KEY)
            } finally {
                clearTimeout(timeoutId)
                closeCheckingOverlay()
            }
        }

        loadAppVersion()

        return () => {
            disposed = true
            clearTimeout(timeoutId)
            closeCheckingOverlay()
        }
    }, [])

    return (
        <View key={refreshKey} className="flex-1 bg-[--bg-color]" style={styles.page}>
            <EasUpdateBootstrap />
            <GlobalIpRestrictionGuard enabled={isFocused} />
            <View className="flex-row items-center justify-between" style={styles.header}>
                <Pressable
                    style={styles.avatarButton}
                    onPress={() => navigation.navigate('PersonalCenter')}
                >
                    <Image
                        source={theme === 'light' ? avatarLight : avatarDark}
                        style={styles.avatar}
                    />
                </Pressable>

                <Pressable
                    activeOpacity={0.7}
                    onPress={() => setSearchVisible(true)}
                    className="flex h-[36px] flex-1 flex-row items-center rounded-full bg-[--color-background-primary50]"
                    style={{ paddingHorizontal: 12 }}
                >
                    <SearchIcon fill="#AFAFAF" />
                    <AlignAndroidText
                        className="text-[14px] text-[--color-text-subtle-weak]"
                        style={{ marginLeft: 8, flex: 1 }}
                        numberOfLines={1}
                    >
                        {hintText || t('toptabs_search')}
                    </AlignAndroidText>
                </Pressable>
                <Pressable onPress={() => showCustomerService()}>
                    <HomeService />
                </Pressable>
                {/* <Pressable
                onPress={() => navigation.push('HomeDrawer')}
                >
                    <HomeMessage />
                </Pressable> */}
            </View>

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl tintColor="#d9d9d9" {...refreshControlProps} />}
            >
                <HomeHead navigation={navigation} refreshKey={refreshKey} />
                <HomeSwiper navigation={navigation} />

                <HomeScreenMarketBlock
                    refreshKey={refreshKey}
                    onPressOpenSearch={() => setSearchVisible(true)}
                />
            </ScrollView>
            <SearchPanel
                visible={searchVisible}
                onClose={() => setSearchVisible(false)}
                hintText={hintText}
                onItemPress={(item, category) => {
                    console.log('[ SearchPanel ] >', { item, category })
                    Keyboard.dismiss()
                    if (category === 'rwa') {
                        navigation.navigate('Stonks100ChartDetailsV2', {
                            ...item,
                            symbol: item.symbol.replace(/\.M$/i, ''),
                        })
                    } else if (category === 'contract') {
                        const isRwaContract = /\.M$/i.test(item.symbol)
                        navigation.navigate(
                            'ContractDetails',
                            isRwaContract
                                ? { ...item, symbol: item.symbol.replace(/\.M$/i, '') }
                                : { ...item, symbol: item.symbol + item.sub_symbol },
                        )
                    } else if (category === 'crypto') {
                        const isRwaContract = /\.M$/i.test(item.symbol)
                        navigation.navigate(
                            'ContractDetails',
                            isRwaContract
                                ? {
                                      ...item,
                                      symbol: item.symbol.replace(/\.M$/i, ''),
                                      marketCategoryKey: 'crypto',
                                  }
                                : {
                                      ...item,
                                      symbol: item.symbol + item.sub_symbol,
                                      marketCategoryKey: 'crypto',
                                  },
                        )
                    }
                    queueMicrotask(() => setSearchVisible(false))
                }}
                onInfoPress={(item, category) => {
                    Keyboard.dismiss()
                    if (category === 'notice') {
                        navigation.navigate('AnnouncementDetails', { id: Number(item.id) })
                    } else if (category === 'm_point') {
                        navigation.navigate('NewsDetails', { id: item.id })
                    }
                    queueMicrotask(() => setSearchVisible(false))
                }}
            />
            {appVersionChecking ? (
                <Pressable
                    style={styles.appVersionCheckBlocker}
                    onPress={() => {}}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                />
            ) : null}
            <AppVersionUpdateModal
                visible={appVersionModalVisible}
                versionInfo={appVersionInfo}
                onClose={() => setAppVersionModalVisible(false)}
            />
        </View>
    )
}
