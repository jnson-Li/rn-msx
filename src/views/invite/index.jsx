import React, { useCallback, useLayoutEffect, useRef } from 'react'
import { View, ScrollView, Pressable } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Image } from 'expo-image'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import InviteShareModal from './components/InviteShareModal'
import { useInviteInfo } from './hooks/useInviteInfo'
import { useAgentSummary } from './hooks/useAgentSummary'
import { useInvitationSummary } from './hooks/useInvitationSummary'
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard'
import { useToast } from '@/hooks/useToast.jsx'
import { addressAbbreviationOther } from '@/utils/utils'
import { jsTheme } from '@/theme/jstheme'
import inviteGiftLight from '@/assets/images/invite/inviteGift_light.png'
import inviteGiftDark from '@/assets/images/invite/inviteGift_dark.png'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import CardRecordIcon from '@/assets/icon/card/CardRecordIcon'
import CopyIcon from '@/assets/icon/CopyIcon'
import ServiceIcon from '@/assets/icon/ServiceIcon'
import { showCustomerService } from '@/utils/intercom'

const ps = (n) => proportionalScale(n)
const pv = (n) => proportionalVerticalScale(n)
const pf = (n) => proportionalFontScale(n)

const StatCard = ({ value, label }) => (
    <View
        className="flex-1 bg-[--color-background-primary100] items-center justify-center"
        style={{ borderRadius: ps(12), padding: ps(14), height: pv(78) }}
    >
        <AppText
            className="font-bold text-[--color-text]"
            style={{ fontSize: pf(18) }}
            fontFamily="bold"
        >
            {value}
        </AppText>
        <AppText
            className="text-[--color-text-subtle]"
            style={{ fontSize: pf(12), marginTop: pv(6) }}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {label}
        </AppText>
    </View>
)

const RateItem = ({ rate, label }) => (
    <View className="flex-col" style={{ gap: pv(2) }}>
        <AppText
            className="font-bold text-[--color-text-green-deep]"
            style={{ fontSize: pf(36), lineHeight: pv(45) }}
            fontFamily="bold"
        >
            {rate}
        </AppText>
        <AppText
            className="text-[--color-text-subtle]"
            style={{ fontSize: pf(12) }}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {label}
        </AppText>
    </View>
)

const COPY_HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 }

const CopyInfoRow = ({ label, value, onCopy, copyable = false }) => (
    <View className="flex-row items-center" style={{ gap: ps(12) }}>
        <AppText
            className="text-[--color-text-subtle]"
            style={{ fontSize: pf(14) }}
            fontFamily="regular"
            useFontForAllLanguages
        >
            {label}
        </AppText>
        <Pressable
            className="flex-1 flex-row items-center justify-end"
            style={{ gap: ps(2), minWidth: 0 }}
            onPress={onCopy}
            disabled={!copyable}
            hitSlop={COPY_HIT_SLOP}
        >
            {({ pressed }) => (
                <>
                    <AppText
                        className="text-[--color-text]"
                        style={{
                            fontSize: pf(14),
                            flexShrink: 1,
                            opacity: pressed && copyable ? 0.6 : 1,
                        }}
                        fontFamily="regular"
                        numberOfLines={1}
                    >
                        {value}
                    </AppText>
                    {copyable ? <CopyIcon size={16} /> : null}
                </>
            )}
        </Pressable>
    </View>
)

const InviteInfoCard = ({ inviteLink, inviteCode, loading, onCopyLink, onCopyCode, t }) => {
    const linkDisplay = loading
        ? '--'
        : inviteLink
          ? addressAbbreviationOther(inviteLink, 12, 4)
          : '--'
    const codeDisplay = loading ? '--' : inviteCode || '--'

    return (
        <View
            className="bg-[--color-background-primary100]"
            style={{ borderRadius: ps(12), padding: ps(14), gap: pv(20) }}
        >
            <CopyInfoRow
                label={t('invite_link')}
                value={linkDisplay}
                onCopy={onCopyLink}
                copyable={!loading && !!inviteLink}
            />
            <CopyInfoRow
                label={t('invite_share_invite_code')}
                value={codeDisplay}
                onCopy={onCopyCode}
                copyable={!loading && !!inviteCode}
            />
        </View>
    )
}

const Invite = () => {
    const navigation = useNavigation()
    const insets = useSafeAreaInsets()
    const inviteShareModalRef = useRef(null)
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]
    const { t } = useTranslation()
    const toast = useToast()
    const { inviteCode, inviteLink, loading, isAgentUser, identityResolved } = useInviteInfo()
    const agentSummary = useAgentSummary(identityResolved && isAgentUser)
    const invitationSummary = useInvitationSummary(identityResolved && !isAgentUser)

    const handleCopy = useCallback(
        async (text) => {
            if (!text || loading) return
            try {
                await useCopyToClipboard(String(text))
                toast.show({
                    message: t('commonall_toast_text_copied'),
                    type: 'success',
                })
            } catch (error) {
                console.error('复制失败:', error)
                toast.show({ message: t('commonall_error_toast') })
            }
        },
        [loading, t, toast],
    )

    const handleCopyLink = useCallback(() => handleCopy(inviteLink), [handleCopy, inviteLink])
    const handleCopyCode = useCallback(() => handleCopy(inviteCode), [handleCopy, inviteCode])

    const handleAgentDetailPress = useCallback(() => {
        toast.show({ message: t('invite_feature_not_yet_open') })
    }, [t, toast])

    const inviteData = isAgentUser ? agentSummary : invitationSummary
    const summaryLoading =
        !identityResolved || (isAgentUser ? agentSummary.loading : invitationSummary.loading)

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <Pressable onPress={() => navigation.navigate('CommissionRecord')}>
                    <CardRecordIcon size={22} />
                </Pressable>
            ),
        })
    }, [navigation])

    return (
        <View className="flex-1 bg-[--bg-color]" style={{ marginTop: pv(17) }}>
            <ScrollView className="flex-1" bounces={false} showsVerticalScrollIndicator={false}>
                {/* 头部内容区 */}
                <View
                    className="flex-row justify-between items-center"
                    style={{ paddingHorizontal: ps(20) }}
                >
                    <View className="flex-col" style={{ gap: pv(14), width: ps(179) }}>
                        <View className="flex-col" style={{ gap: pv(8) }}>
                            <AppText
                                className="font-semibold text-[--color-text]"
                                style={{ fontSize: pf(28), lineHeight: pv(35) }}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {t('invite_share_modal_title')}
                            </AppText>
                            <AppText
                                className="font-semibold text-[--color-text]"
                                style={{ fontSize: pf(28), lineHeight: pv(35) }}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {t('invite_title_together')}
                                <AppText
                                    className={`font-semibold ${isAgentUser ? 'text-[--color-bg-green-rh]' : 'text-[--color-text-green-deep]'}`}
                                    style={{ fontSize: pf(28), lineHeight: pv(30) }}
                                    fontFamily="semibold"
                                >
                                    {t('invite_title_earn_coins')}
                                </AppText>
                            </AppText>
                        </View>
                        <AppText
                            className="text-[--color-text-subtle]"
                            style={{ fontSize: pf(14) }}
                            fontFamily="regular"
                            useFontForAllLanguages
                        >
                            {t('invite_commission_desc_prefix')}
                            <AppText
                                className="font-semibold text-[--color-text]"
                                style={{ fontSize: pf(16) }}
                                fontFamily="semibold"
                            >
                                {' '}
                                20%{' '}
                            </AppText>
                            {t('invite_commission_desc_suffix')}
                        </AppText>
                    </View>

                    <Image
                        source={theme === 'light' ? inviteGiftLight : inviteGiftDark}
                        style={{ width: ps(170), height: pv(128) }}
                        contentFit="contain"
                    />
                </View>

                {/* 返佣数据区 */}
                <View
                    className="flex-col"
                    style={{ gap: pv(16), paddingHorizontal: ps(20), marginTop: pv(30) }}
                >
                    {isAgentUser ? (
                        <>
                            <View className="flex-row items-center" style={{ gap: ps(38) }}>
                                <RateItem
                                    rate={agentSummary.loading ? '--' : inviteData.spotRate}
                                    label={t('invite_spot_rebate_rate')}
                                />
                                <RateItem
                                    rate={agentSummary.loading ? '--' : inviteData.contractRate}
                                    label={t('invite_contract_rebate_rate')}
                                />
                            </View>

                            <View className="flex-col" style={{ gap: ps(10) }}>
                                <View className="flex-row" style={{ gap: ps(10) }}>
                                    <StatCard
                                        value={agentSummary.loading ? '--' : inviteData.totalRebate}
                                        label={t('invite_total_rebate_usdt')}
                                    />
                                    <StatCard
                                        value={
                                            agentSummary.loading ? '--' : inviteData.yesterdayRebate
                                        }
                                        label={t('invite_yesterday_rebate_usdt')}
                                    />
                                </View>
                                <View className="flex-row" style={{ gap: ps(10) }}>
                                    <StatCard
                                        value={
                                            agentSummary.loading
                                                ? '--'
                                                : inviteData.directInviteCount
                                        }
                                        label={t('invite_direct_invite_count')}
                                    />
                                    <StatCard
                                        value={agentSummary.loading ? '--' : inviteData.teamCount}
                                        label={t('invite_team_count')}
                                    />
                                </View>
                            </View>
                        </>
                    ) : (
                        <>
                            <RateItem
                                rate={summaryLoading ? '--' : inviteData.rebateRate}
                                label={t('invite_your_rebate_rate')}
                            />

                            <View
                                className="bg-[--color-background-primary100] items-center justify-center"
                                style={{
                                    borderRadius: ps(12),
                                    padding: ps(14),
                                    height: pv(78),
                                }}
                            >
                                <AppText
                                    className="font-bold text-[--color-text]"
                                    style={{ fontSize: pf(18) }}
                                    fontFamily="bold"
                                >
                                    {summaryLoading ? '--' : inviteData.totalRebate}
                                </AppText>
                                <AppText
                                    className="text-[--color-text-subtle]"
                                    style={{ fontSize: pf(12), marginTop: pv(6) }}
                                    fontFamily="regular"
                                    useFontForAllLanguages
                                >
                                    {t('invite_total_rebate_usdt')}
                                </AppText>
                            </View>

                            <View className="flex-row" style={{ gap: ps(10) }}>
                                <StatCard
                                    value={summaryLoading ? '--' : inviteData.yesterdayRebate}
                                    label={t('invite_yesterday_rebate_usdt')}
                                />
                                <StatCard
                                    value={summaryLoading ? '--' : inviteData.directInviteCount}
                                    label={t('invite_direct_invite_count')}
                                />
                            </View>
                        </>
                    )}
                    <InviteInfoCard
                        inviteLink={inviteLink}
                        inviteCode={inviteCode}
                        loading={loading}
                        onCopyLink={handleCopyLink}
                        onCopyCode={handleCopyCode}
                        t={t}
                    />
                </View>

                {/* 咨询客服 */}
                <Pressable
                    className="flex-row justify-center items-center"
                    onPress={() => {
                        showCustomerService && showCustomerService()
                    }}
                    style={{
                        gap: ps(4),
                        paddingVertical: pv(12),
                        marginTop: pv(66),
                    }}
                >
                    <ServiceIcon size={14} fill={palette.colorTextSubtleWeak} />
                    <AppText
                        className="text-[--color-text-subtle-weak]"
                        style={{ fontSize: pf(12) }}
                        fontFamily="regular"
                        useFontForAllLanguages
                    >
                        {t('invite_contact_support')}
                    </AppText>
                </Pressable>
            </ScrollView>

            <InviteShareModal
                ref={inviteShareModalRef}
                inviteCode={inviteCode}
                inviteLink={inviteLink}
            />

            {/* 底部操作栏 */}
            <View
                className="flex-row items-center"
                style={{
                    gap: ps(12),
                    paddingHorizontal: ps(20),
                    paddingBottom: Math.max(insets.bottom, pv(32)),
                }}
            >
                {isAgentUser ? (
                    <AppButton
                        type="inviteOutline"
                        className="flex-1 rounded-full border border-[--color-border-header3]"
                        style={{ height: pv(44) }}
                        onPress={handleAgentDetailPress}
                    >
                        <View className="items-center justify-center">
                            <AppText
                                className="font-medium text-[--color-text] text-center"
                                style={{ fontSize: pf(16) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {t('invite_detailed_data')}
                            </AppText>
                            <AppText
                                className="font-medium text-[--color-text-subtle] text-center"
                                style={{ fontSize: pf(10) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {t('invite_go_to_agent_backend')}
                            </AppText>
                        </View>
                    </AppButton>
                ) : (
                    <AppButton
                        type="inviteOutline"
                        className="flex-1 rounded-full border border-[--color-border-header3]"
                        style={{ height: pv(44) }}
                        onPress={() => navigation.navigate('AgentApply')}
                    >
                        <View className="items-center justify-center">
                            <AppText
                                className="font-medium text-[--color-text] text-center"
                                style={{ fontSize: pf(16) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {t('invite_join_agent_plan')}
                            </AppText>
                            <AppText
                                className="font-medium text-[--color-text-subtle] text-center"
                                style={{ fontSize: pf(10) }}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {t('invite_higher_rebate_rate')}
                            </AppText>
                        </View>
                    </AppButton>
                )}

                <AppButton
                    type="green"
                    className="flex-1 rounded-full"
                    style={{ height: pv(44) }}
                    textClassName="text-center"
                    textStyle={{ fontSize: pf(16), lineHeight: pv(22) }}
                    onPress={() => inviteShareModalRef.current?.open()}
                >
                    {t('invite_share_modal_title')}
                </AppButton>
            </View>
        </View>
    )
}

export default Invite
