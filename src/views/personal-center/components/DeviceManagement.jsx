import React, { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import AppText from '@/components/AppText'
import BackuconV2 from '@/assets/icon/BackuconV2'
import { RightArrow3 } from '@/assets/icon'
import WebIcon from '@/assets/icon/accont/WebIcon'
import PhoneIcon from '@/assets/icon/accont/PhoneIcon'
import DeviceLogoutSheet from '@/views/personal-center/components/DeviceLogoutSheet'
import { getLoggedInDevices, logoutDevice } from '@/api/auth'
import { formatTimestamp } from '@/utils/utils'
import { forceLogoutToLogin } from '@/utils/logout'
import { useToast } from '@/hooks/useToast.jsx'
import useLoggedOutDevices from '@/views/personal-center/hooks/useLoggedOutDevices'
import DeviceManagementSkeleton from '@/views/personal-center/components/DeviceManagementSkeleton'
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
    sectionHeader: {
        height: proportionalVerticalScale(44),
        justifyContent: 'center',
        paddingHorizontal: proportionalScale(20),
        borderBottomWidth: 1,
    },
    sectionTitle: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
        fontWeight: '500',
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(20),
        borderBottomWidth: 1,
        gap: proportionalScale(12),
    },
    itemLeft: {
        flex: 1,
        gap: proportionalVerticalScale(4),
    },
    itemTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
        flexWrap: 'wrap',
    },
    itemTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    currentBadge: {
        borderWidth: 0.5,
        borderRadius: proportionalScale(4),
        paddingHorizontal: proportionalScale(4),
        height: proportionalVerticalScale(18),
        justifyContent: 'center',
    },
    currentBadgeText: {
        fontSize: proportionalFontScale(10),
        lineHeight: proportionalFontScale(14),
    },
    itemMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(10),
    },
    itemMetaText: {
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalFontScale(16),
    },
    logoutButton: {
        borderRadius: proportionalScale(100),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(8),
    },
    logoutButtonText: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        fontWeight: '500',
    },
    sectionGap: {
        height: proportionalVerticalScale(12),
    },
})

export default function DeviceManagement() {
    const navigation = useNavigation()
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const toast = useToast()
    const logoutSheetRef = useRef(null)
    const [loggingOutDevice, setLoggingOutDevice] = useState(false)
    const [selectedDevice, setSelectedDevice] = useState(null)
    const [loggedInDevices, setLoggedInDevices] = useState([])
    const [loginLoading, setLoginLoading] = useState(true)

    const {
        loggedOutData,
        refreshing: logoutRefreshing,
        loadingMore: logoutLoadingMore,
        hasMore: logoutHasMore,
        onRefresh: onLogoutRefresh,
        onEndReached: onLogoutEndReached,
        loggedOutKeyExtractor,
        renderFooter: renderLogoutFooter,
        renderLoggedOutEmpty,
    } = useLoggedOutDevices()

    const fetchDevices = useCallback(async () => {
        setLoginLoading(true)
        try {
            const res = await getLoggedInDevices()
            if (res?.extra?.code !== 0) {
                setLoggedInDevices([])
                return
            }
            const list = res.data || []
            setLoggedInDevices(
                list.map((item) => ({
                    ...item,
                    id: item.session_id,
                    location: [item.country, item.city].filter(Boolean).join('-'),
                    loginTime: formatTimestamp(item.login_time * 1000),
                })),
            )
        } catch (err) {
            setLoggedInDevices([])
        } finally {
            setLoginLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchDevices()
    }, [fetchDevices])

    // 下拉刷新同时刷新已登录设备和已退出设备
    const handleRefresh = useCallback(() => {
        fetchDevices()
        onLogoutRefresh()
    }, [fetchDevices, onLogoutRefresh])

    const openLogoutSheet = useCallback((device) => {
        setSelectedDevice(device)
        logoutSheetRef.current?.open()
    }, [])

    const handleConfirmLogout = useCallback(async (device) => {
        if (!device || loggingOutDevice) return
        // 面板保持打开并置为 loading，退出设备是网络请求，先关面板会让用户以为没点上
        setLoggingOutDevice(true)
        try {
            const res = await logoutDevice({
                deviceId: device.session_id,
                sessionId: device.session_id,
            })
            if (res?.extra?.code !== 0) {
                toast.show({
                    message: res?.extra?.msg || t('common_operation_failed'),
                    type: 'error',
                })
                return
            }
            // 当前设备退出：清缓存、跳转登录页
            if (device.current) {
                await forceLogoutToLogin()
                return
            }
            // 非当前设备：刷新已登录和已退出设备列表
            fetchDevices()
            onLogoutRefresh()
        } catch (err) {
            toast.show({
                message: t('common_operation_failed'),
                type: 'error',
            })
        } finally {
            // 当前设备退出时本页已被 reset 卸载，setState 是空操作；这里主要兜底其余路径
            setLoggingOutDevice(false)
            logoutSheetRef.current?.close()
        }
    }, [fetchDevices, onLogoutRefresh, toast, t, loggingOutDevice])

    const openDeviceDetail = useCallback(
        (device) => {
            navigation.navigate('DeviceDetail', { device })
        },
        [navigation],
    )

    const renderDeviceIcon = (side) => {
        const size = proportionalScale(20)
        return side === 'app' ? (
            <PhoneIcon width={size} height={size} />
        ) : (
            <WebIcon width={size} height={size} />
        )
    }

    const renderLoggedInItem = (device) => (
        <View
            key={device.session_id}
            style={styles.listItem}
            className="border-b border-[--color-border-line]"
        >
            <View style={styles.itemLeft}>
                <View style={styles.itemTitleRow}>
                    {renderDeviceIcon(device.side)}
                    <AppText className="text-[--color-text]" style={styles.itemTitle} fontFamily="medium">
                        {device.device_name}
                    </AppText>
                    {device.current && (
                        <View
                            style={styles.currentBadge}
                            className="border-[--color-text-green-deep]"
                        >
                            <AppText
                                className="text-[--color-text-green-deep]"
                                style={styles.currentBadgeText}
                                fontFamily="regular"
                            >
                                {t('personal_center_current_device')}
                            </AppText>
                        </View>
                    )}
                </View>
                <View style={styles.itemMeta}>
                    <AppText className="text-[--color-text-weak]" style={styles.itemMetaText} fontFamily="regular">
                        {device.loginTime}
                    </AppText>
                    <AppText className="text-[--color-text-weak]" style={styles.itemMetaText} fontFamily="regular">
                        {device.location}
                    </AppText>
                </View>
            </View>
            <Pressable
                style={styles.logoutButton}
                className="bg-[--color-background-primary100]"
                onPress={() => openLogoutSheet(device)}
            >
                <AppText className="text-[--color-text]" style={styles.logoutButtonText} fontFamily="medium">
                    {t('personal_center_logout_device')}
                </AppText>
            </Pressable>
        </View>
    )

    const renderLoggedOutItem = useCallback(
        ({ item }) => {
            const location = [item.country, item.city].filter(Boolean).join('-')
            const loginTime = formatTimestamp(item.login_time * 1000)
            return (
                <Pressable
                    style={styles.listItem}
                    className="border-b border-[--color-border-line]"
                    onPress={() => openDeviceDetail(item)}
                >
                    <View style={styles.itemLeft}>
                        <View style={styles.itemTitleRow}>
                            {renderDeviceIcon(item.side)}
                            <AppText
                                className="text-[--color-text-subtle-weak]"
                                style={styles.itemTitle}
                                fontFamily="medium"
                            >
                                {item.device_name}
                            </AppText>
                        </View>
                        <View style={styles.itemMeta}>
                            <AppText
                                className="text-[--color-text-subtle-weak]"
                                style={styles.itemMetaText}
                                fontFamily="regular"
                            >
                                {loginTime}
                            </AppText>
                            <AppText
                                className="text-[--color-text-subtle-weak]"
                                style={styles.itemMetaText}
                                fontFamily="regular"
                            >
                                {location}
                            </AppText>
                        </View>
                    </View>
                    <RightArrow3 size={proportionalScale(16)} />
                </Pressable>
            )
        },
        [t, openDeviceDetail],
    )

    const renderListHeader = useCallback(
        () => (
            <>
                <View
                    style={styles.sectionHeader}
                    className="border-b border-[--color-border-line]"
                >
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.sectionTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_logged_in_devices')}
                    </AppText>
                </View>
                {loggedInDevices.map(renderLoggedInItem)}

                <View style={styles.sectionGap} />

                <View
                    style={styles.sectionHeader}
                    className="border-b border-[--color-border-line]"
                >
                    <AppText
                        className="text-[--color-text-subtle]"
                        style={styles.sectionTitle}
                        fontFamily="medium"
                    >
                        {t('personal_center_logged_out_devices')}
                    </AppText>
                </View>
            </>
        ),
        [loggedInDevices, t],
    )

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
                    {t('personal_center_device_management')}
                </AppText>
            </View>

            {loginLoading && logoutRefreshing && loggedOutData.length === 0 ? (
                <DeviceManagementSkeleton />
            ) : (
                <FlatList
                    data={loggedOutData}
                    renderItem={renderLoggedOutItem}
                    keyExtractor={loggedOutKeyExtractor}
                    ListHeaderComponent={renderListHeader}
                    ListFooterComponent={renderLogoutFooter}
                    ListEmptyComponent={renderLoggedOutEmpty}
                    refreshing={logoutRefreshing}
                    onRefresh={handleRefresh}
                    onEndReached={onLogoutEndReached}
                    onEndReachedThreshold={0.3}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: proportionalVerticalScale(24) }}
                />
            )}

            <DeviceLogoutSheet
                ref={logoutSheetRef}
                device={selectedDevice}
                loading={loggingOutDevice}
                onConfirm={handleConfirmLogout}
            />
        </View>
    )
}
