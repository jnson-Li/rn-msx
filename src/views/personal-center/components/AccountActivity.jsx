import React, { useCallback, useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/core'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import AppText from '@/components/AppText'
import BackuconV2 from '@/assets/icon/BackuconV2'
import WebIcon from '@/assets/icon/accont/WebIcon'
import PhoneIcon from '@/assets/icon/accont/PhoneIcon'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { formatTimestamp } from '@/utils/utils'
import useLoginHistory from '@/views/personal-center/hooks/useLoginHistory'
import useSecurityHistory from '@/views/personal-center/hooks/useSecurityHistory'
import AccountActivitySkeleton from '@/views/personal-center/components/AccountActivitySkeleton'
import EmptyDataComponent from '@/components/EmptyDataComponent'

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
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: proportionalScale(20),
        borderBottomWidth: 1,
        gap: proportionalScale(24),
    },
    tabItem: {
        alignItems: 'center',
        paddingBottom: proportionalVerticalScale(10),
        paddingTop: proportionalVerticalScale(10),
    },
    tabTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    indicator: {
        position: 'absolute',
        bottom: 0,
        width: proportionalScale(16),
        height: proportionalVerticalScale(2),
    },
    listItem: {
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(20),
        borderBottomWidth: 1,
        gap: proportionalVerticalScale(16),
    },
    itemHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    itemTitle: {
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: proportionalScale(12),
    },
    detailLabel: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        flexShrink: 0,
    },
    detailValue: {
        fontSize: proportionalFontScale(14),
        lineHeight: proportionalFontScale(20),
        textAlign: 'right',
        flex: 1,
    },
    detailList: {
        gap: proportionalVerticalScale(12),
    },
})

function DetailRow({ label, value }) {
    return (
        <View style={styles.detailRow}>
            <AppText className="text-[--color-text-subtle]" style={styles.detailLabel} fontFamily="regular">
                {label}
            </AppText>
            <AppText
                className="text-[--color-text]"
                style={styles.detailValue}
                fontFamily="regular"
                numberOfLines={1}
            >
                {value}
            </AppText>
        </View>
    )
}

export default function AccountActivity() {
    const navigation = useNavigation()
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const [activeTab, setActiveTab] = useState('login')

    const {
        loginData,
        refreshing,
        onRefresh,
        onEndReached,
        loginKeyExtractor,
        renderFooter,
        renderLoginEmpty,
    } = useLoginHistory()

    const {
        securityData,
        refreshing: securityRefreshing,
        onRefresh: onSecurityRefresh,
        onEndReached: onSecurityEndReached,
        securityKeyExtractor,
        renderFooter: renderSecurityFooter,
        renderSecurityEmpty,
    } = useSecurityHistory()

    const tabs = useMemo(
        () => [
            { key: 'login', title: t('personal_center_login_history') },
            { key: 'security', title: t('personal_center_security_operation_history') },
        ],
        [t],
    )

    // 操作类型 -> 多语言 key 映射
    const getSecurityTypeLabel = useCallback((type, t) => {
        const labelMap = {
            password_login_verified: t('personal_center_security_action_password_login'),
            change_password: t('personal_center_security_action_change_password'),
            bind_2fa: t('personal_center_security_action_bind_2fa'),
            rebind_2fa: t('personal_center_security_action_rebind_2fa'),
            unbind_2fa: t('personal_center_security_action_unbind_2fa'),
            set_phishing_code: t('personal_center_security_action_set_phishing_code'),
            update_phishing_code: t('personal_center_security_action_update_phishing_code'),
        }
        return labelMap[type] || type
    }, [])

    // 根据 side 渲染设备图标
    const renderSideIcon = useCallback((side) => {
        const size = proportionalScale(20)
        return side === 'app' ? (
            <PhoneIcon width={size} height={size} />
        ) : (
            <WebIcon width={size} height={size} />
        )
    }, [])

    // 组装登录地址：country-city
    const formatAddress = useCallback((country, city) => {
        const parts = [country, city].filter(Boolean)
        return parts.length > 0 ? parts.join('-') : '--'
    }, [])

    const renderLoginItem = useCallback(
        ({ item }) => (
            <View
                style={styles.listItem}
                className="border-b border-[--color-border-line]"
            >
                <View style={styles.itemHeader}>
                    {renderSideIcon(item.side)}
                    <AppText
                        className="text-[--color-text] flex-1"
                        style={styles.itemTitle}
                        fontFamily="medium"
                        numberOfLines={1}
                    >
                        {item.device_name || '--'}
                    </AppText>
                </View>
                <View style={styles.detailList}>
                    <DetailRow
                        label={t('personal_center_login_time')}
                        value={formatTimestamp(item.login_time * 1000)}
                    />
                    <DetailRow label={t('personal_center_login_ip')} value={item.login_ip || '--'} />
                    <DetailRow
                        label={t('personal_center_login_address')}
                        value={formatAddress(item.country, item.city)}
                    />
                </View>
            </View>
        ),
        [renderSideIcon, formatAddress, t],
    )

    const renderSecurityItem = useCallback(
        ({ item }) => (
            <View
                style={styles.listItem}
                className="border-b border-[--color-border-line]"
            >
                <View style={styles.itemHeader}>
                    {renderSideIcon(item.side)}
                    <AppText
                        className="text-[--color-text] flex-1"
                        style={styles.itemTitle}
                        fontFamily="medium"
                        numberOfLines={1}
                    >
                        {getSecurityTypeLabel(item.type, t)}
                    </AppText>
                </View>
                <View style={styles.detailList}>
                    <DetailRow
                        label={t('personal_center_login_time')}
                        value={formatTimestamp(item.login_time * 1000)}
                    />
                    <DetailRow label={t('personal_center_login_address')} value={formatAddress(item.country, item.city)} />
                    <DetailRow label={t('personal_center_login_ip')} value={item.login_ip || '--'} />
                    <DetailRow label={t('personal_center_device')} value={item.device_name || '--'} />
                </View>
            </View>
        ),
        [renderSideIcon, formatAddress, t],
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
                    {t('personal_center_account_activity')}
                </AppText>
            </View>

            <View style={styles.tabBar} className="border-b border-[--color-border-line]">
                {tabs.map((tab) => {
                    const focused = activeTab === tab.key
                    return (
                        <Pressable key={tab.key} style={styles.tabItem} onPress={() => setActiveTab(tab.key)}>
                            <AppText
                                className={focused ? 'text-[--color-text]' : 'text-[--color-text-subtle-weak]'}
                                style={styles.tabTitle}
                                fontFamily="medium"
                            >
                                {tab.title}
                            </AppText>
                            {focused && (
                                <View className="bg-[--color-text]" style={styles.indicator} />
                            )}
                        </Pressable>
                    )
                })}
            </View>

            {activeTab === 'login' ? (
                <FlatList
                    data={loginData}
                    keyExtractor={loginKeyExtractor}
                    renderItem={renderLoginItem}
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    onEndReached={onEndReached}
                    onEndReachedThreshold={0.2}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingBottom: proportionalVerticalScale(24),
                        flexGrow: 1,
                    }}
                    ListEmptyComponent={
                        refreshing && loginData.length === 0
                            ? () => <AccountActivitySkeleton />
                            : renderLoginEmpty
                    }
                    ListFooterComponent={renderFooter}
                />
            ) : (
                <FlatList
                    data={securityData}
                    keyExtractor={securityKeyExtractor}
                    renderItem={renderSecurityItem}
                    refreshing={securityRefreshing}
                    onRefresh={onSecurityRefresh}
                    onEndReached={onSecurityEndReached}
                    onEndReachedThreshold={0.2}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingBottom: proportionalVerticalScale(24),
                        flexGrow: 1,
                    }}
                    ListEmptyComponent={
                        securityRefreshing && securityData.length === 0
                            ? () => <AccountActivitySkeleton />
                            : renderSecurityEmpty
                    }
                    ListFooterComponent={renderSecurityFooter}
                />
            )}
        </View>
    )
}
