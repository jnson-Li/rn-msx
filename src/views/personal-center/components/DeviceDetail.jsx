import React from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/core'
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
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
        fontWeight: '500',
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: proportionalScale(8),
    },
    content: {
        paddingHorizontal: proportionalScale(20),
        paddingVertical: proportionalVerticalScale(20),
        borderBottomWidth: 1,
        gap: proportionalVerticalScale(12),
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
                numberOfLines={2}
            >
                {value}
            </AppText>
        </View>
    )
}

export default function DeviceDetail() {
    const navigation = useNavigation()
    const route = useRoute()
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()

    const device = route.params?.device || {}

    const deviceName = device.device_name || '--'
    const loginTime = device.login_time ? formatTimestamp(device.login_time * 1000) : '--'
    const loginIp = device.login_ip || '--'
    const loginAddress = [device.country, device.city].filter(Boolean).join('-') || '--'
    const side = device.side || ''

    const renderDeviceIcon = () => {
        const size = proportionalScale(20)
        return side === 'app' ? (
            <PhoneIcon width={size} height={size} />
        ) : (
            <WebIcon width={size} height={size} />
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
                <View style={styles.titleRow}>
                    {renderDeviceIcon()}
                    <AppText className="text-[--color-text]" style={styles.title} fontFamily="medium">
                        {deviceName}
                    </AppText>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: proportionalVerticalScale(24) }}
            >
                <View style={styles.content} className="border-b border-[--color-border-line]">
                    <DetailRow label={t('personal_center_login_time')} value={loginTime} />
                    <DetailRow label={t('personal_center_login_ip')} value={loginIp} />
                    <DetailRow label={t('personal_center_login_address')} value={loginAddress} />
                </View>
            </ScrollView>
        </View>
    )
}
