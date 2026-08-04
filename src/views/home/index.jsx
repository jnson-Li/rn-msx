import { RefreshControl, ScrollView, StyleSheet, Pressable, View, Keyboard } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { useNavigation, useFocusEffect } from '@react-navigation/core'
import HomeHead from './components/HomeHead'
import HomeSwiper from './components/HomeSwiper'
import { useRemountRefresh } from '@/hooks/useRemountRefresh'
import HomeScreenMarketBlock from './components/HomeScreenMarketBlock'
import { proportionalScale, proportionalVerticalScale, scale } from '@/utils/size-matters'
import avatarLight from '@/assets/images/homeImgs/avatar.png'
import avatarDark from '@/assets/images/homeImgs/avatar_dark.png'
import { useSelector } from 'react-redux'
import { showCustomerService } from '@/utils/intercom'
import HomeService from '@/assets/icon/HomeService'
import { useTranslation } from 'react-i18next'
import AlignAndroidText from '@/components/AlignAndroidText'
import SearchPanel from '@/components/search/SearchPanel'
import { getSearchHint } from '@/api/search'
import { totalUnread } from '@/api/message-center'
import { useRequireLogin } from '@/hooks/useRequireLogin'
import SearchIcon from '@/assets/icon/search/SearchIcon'
import EasUpdateBootstrap from '@/components/EasUpdateBootstrap'
import { buildContractDetailsRouteParams } from '@/features/trade/shared/utils/contractDetailsRoute'
import { Image } from 'expo-image'
import { AlertIcon } from '@/assets/icon'
import AppText from '@/components/AppText'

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
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    avatar: {
        width: proportionalScale(30),
        height: proportionalScale(30),
    },
    alertIcon: {
        width: scale(22),
        height: scale(22),
    },
    // 绝对定位的子元素宽度会被 22px 的父容器限制，导致 "99+" 换行，故按位数给定固定宽度
    unreadBadge: {
        height: scale(13),
        borderRadius: scale(8),
        top: scale(-6),
        left: scale(12),
    },
    unreadBadgeText: {
        fontSize: scale(9),
    },
})

export default function HomePage() {
    const navigation = useNavigation()
    const { refreshKey, refreshControlProps } = useRemountRefresh()
    const { theme, userInfo, isLoggedIn } = useSelector((state) => state.user)
    const { requireLogin } = useRequireLogin()
    const { t, i18n } = useTranslation()
    const [searchVisible, setSearchVisible] = useState(false)
    const [hintText, setHintText] = useState('')
    const [unreadCount, setUnreadCount] = useState(0)
    // 未登录时强制默认头像：登出后在途 profile 仍可能把 userInfo 写回，不能只看 preference.avatar
    const avatarSource =
        isLoggedIn && userInfo?.preference?.avatar
            ? { uri: userInfo.preference.avatar }
            : theme === 'light'
              ? avatarLight
              : avatarDark

    // 页面获得焦点（含从消息中心返回）和下拉刷新时更新未读消息数
    useFocusEffect(
        useCallback(() => {
            if (!isLoggedIn) {
                setUnreadCount(0)
                return
            }
            totalUnread()
                .then((res) => {
                    if (res?.extra?.code !== 0) return
                    const data = res.data
                    const count =
                        typeof data === 'object' && data !== null
                            ? (data.unreadCount ?? data.count ?? data.total ?? 0)
                            : data
                    setUnreadCount(Number(count) || 0)
                })
                .catch(() => {})
        }, [isLoggedIn, refreshKey]),
    )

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

    return (
        <View className="flex-1 bg-[--bg-color]" style={styles.page}>
            <EasUpdateBootstrap />
            <View className="flex-row items-center justify-between" style={styles.header}>
                <Pressable
                    style={styles.avatarButton}
                    onPress={() => navigation.navigate('PersonalCenter')}
                >
                    <Image
                        key={
                            isLoggedIn
                                ? `${userInfo?.preference?.avatar}-${String(userInfo?.preference?.ut)}`
                                : `guest-${theme}`
                        }
                        source={avatarSource}
                        style={styles.avatar}
                        cachePolicy="none"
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
                <Pressable
                    onPress={() => requireLogin(() => navigation.navigate('MessageCenter'))}
                >
                    <View className="relative" style={styles.alertIcon}>
                        <AlertIcon />
                        {unreadCount > 0 && (
                            <View
                                className="absolute bg-[--color-text-error] items-center justify-center"
                                style={[
                                    styles.unreadBadge,
                                    {
                                        width: scale(
                                            unreadCount > 99 ? 25 : unreadCount > 9 ? 19 : 14,
                                        ),
                                    },
                                ]}
                            >
                                <AppText
                                    className="text-[--color-text-white]"
                                    style={styles.unreadBadgeText}
                                    numberOfLines={1}
                                >
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </AppText>
                            </View>
                        )}
                    </View>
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
                    Keyboard.dismiss()
                    if (category === 'rwa') {
                        navigation.navigate('Stonks100ChartDetailsV2', {
                            ...item,
                            symbol: item.symbol.replace(/\.M$/i, ''),
                        })
                    } else if (category === 'contract') {
                        navigation.navigate(
                            'ContractDetails',
                            buildContractDetailsRouteParams(item),
                        )
                    } else if (category === 'crypto') {
                        // TODO: 后期改造 — 搜索「数字货币」不应只特判 MSX；
                        // 目前仅 MSX 跳转数字货币现货 K 线详情页（CryptoSpotChartDetails），
                        // 其它币种仍进合约详情。与行情现货数字货币列表对 MSX 的特殊处理保持一致。
                        if (String(item.symbol).toUpperCase() === 'MSX') {
                            navigation.navigate('CryptoSpotChartDetails', {
                                ...item,
                                symbol: item.symbol,
                            })
                        } else {
                            navigation.navigate(
                                'ContractDetails',
                                buildContractDetailsRouteParams({
                                    ...item,
                                    marketCategoryKey: 'crypto',
                                }),
                            )
                        }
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
        </View>
    )
}
