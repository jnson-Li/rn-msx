import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Dimensions, Pressable, ScrollView, View } from 'react-native'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import AppText from '@/components/AppText'
import BottomCard from '@/components/BottomCard'
import { getCardCouponCenterDetail } from '@/api/card'

const SHEET_SNAP_POINTS = ['70%']
const SHEET_HANDLE_HEIGHT = 24
const SHEET_INNER_PADDING = 16

const TRIAL_BONUS_RULE_KEYS = [
    'trial_bonus_rules1',
    'trial_bonus_rules2',
    'trial_bonus_rules3',
    'trial_bonus_rules4',
    'trial_bonus_rules5',
]

const TRIAL_BONUS_AGENT_RULE_KEYS = [
    'trial_bonus_agent_rules1',
    'trial_bonus_agent_rules2',
    'trial_bonus_agent_rules3',
    'trial_bonus_agent_rules4',
]

const formatLossDeductRatio = (value) => {
    if (value === null || value === undefined || value === '') return '--'
    const num = Number(value)
    if (Number.isNaN(num)) return String(value)
    if (num > 0 && num <= 1) return `${num * 100}%`
    return `${num}%`
}

const formatTimestamp = (value) => {
    const num = Number(value)
    if (!value || Number.isNaN(num) || num <= 0) return '--'
    const ms = num < 1e12 ? num * 1000 : num
    const parsed = dayjs(ms)
    return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm') : '--'
}

const extractDetail = (res) => {
    if (res?.extra?.code !== 0) return null
    return res?.data ?? null
}

const fetchCardCouponDetail = async (rewardId) => {
    const res = await getCardCouponCenterDetail({ rewardId })
    return extractDetail(res)
}

function DetailRow({ label, value }) {
    return (
        <View className="h-[20px] w-full flex-row items-center justify-between">
            <AppText className="text-[14px] text-[--color-text-subtle]" fontFamily="regular">
                {label}
            </AppText>
            <AppText
                className="text-[14px] text-[--color-text]"
                fontFamily="medium"
                useFontForAllLanguages
            >
                {value}
            </AppText>
        </View>
    )
}

export default function CardCouponDetailSheet({ isOpen, coupon, onClose }) {
    const { t } = useTranslation()
    const insets = useSafeAreaInsets()
    const sheetRef = useRef(null)
    const isSheetVisibleRef = useRef(false)
    const [detail, setDetail] = useState(null)
    const [loading, setLoading] = useState(false)
    const rewardId = coupon?.rewardId

    const sheetBodyHeight = useMemo(() => {
        const windowHeight = Dimensions.get('window').height
        const bottomPadding = insets.bottom > 0 ? insets.bottom + 20 : 20
        return windowHeight * 0.7 - SHEET_HANDLE_HEIGHT - SHEET_INNER_PADDING - bottomPadding
    }, [insets.bottom])

    useEffect(() => {
        if (isOpen) {
            const frame = requestAnimationFrame(() => {
                sheetRef.current?.open()
            })
            return () => cancelAnimationFrame(frame)
        }
        if (isSheetVisibleRef.current) {
            sheetRef.current?.close()
        }
    }, [isOpen])

    useEffect(() => {
        if (!isOpen || !rewardId) {
            setDetail(null)
            setLoading(false)
            return
        }

        let cancelled = false

        const loadDetail = async () => {
            setLoading(true)
            setDetail(null)

            try {
                const nextDetail = await fetchCardCouponDetail(rewardId)
                if (cancelled) return
                setDetail(nextDetail)
            } catch {
                if (cancelled) return
                setDetail(null)
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        loadDetail()

        return () => {
            cancelled = true
        }
    }, [isOpen, rewardId])

    const handleSheetChanges = useCallback(
        (visible) => {
            isSheetVisibleRef.current = visible
            if (!visible) onClose?.()
        },
        [onClose],
    )

    const handleSheetDismiss = useCallback(() => {
        isSheetVisibleRef.current = false
        onClose?.()
    }, [onClose])

    const handleClosePress = useCallback(() => {
        sheetRef.current?.close()
        onClose?.()
    }, [onClose])

    const claimTime = formatTimestamp(detail?.activatedAt)
    const expireTime = formatTimestamp(detail?.expireAt)
    const trialFundType = Number(detail?.trialFundType ?? coupon?.trialFundType)
    const applicableScenes =
        trialFundType === 1
            ? t('card_center_detail_applicable_scenes_1')
            : trialFundType === 2
              ? t('card_center_detail_applicable_scenes_2')
              : detail?.applicableScenarios || '--'

    const detailLines = useMemo(() => {
        if (trialFundType === 1) {
            return TRIAL_BONUS_RULE_KEYS.map((key) => t(key))
        }

        if (trialFundType === 2) {
            const ratio = formatLossDeductRatio(detail?.lossDeductRatio ?? coupon?.lossDeductRatio)
            return TRIAL_BONUS_AGENT_RULE_KEYS.map((key) => t(key, { ratio }))
        }

        const detailText = detail?.displayDetail?.trim()
        if (!detailText) return []
        return detailText.split('\n').filter(Boolean)
    }, [coupon?.lossDeductRatio, coupon?.trialFundType, detail, t])

    return (
        <BottomCard
            ref={sheetRef}
            name="cardCouponDetail"
            snapPoints={SHEET_SNAP_POINTS}
            scrollEnabled={false}
            enableDynamicSizing={false}
            handleChanges={handleSheetChanges}
            handleDismiss={handleSheetDismiss}
        >
            <View style={{ height: sheetBodyHeight, justifyContent: 'space-between' }}>
                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator size="small" color="#999" />
                    </View>
                ) : (
                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={{ gap: 22, paddingBottom: 12 }}
                        showsVerticalScrollIndicator={false}
                    >
                        <AppText
                            className="text-center text-[18px] leading-[24px] text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t('card_center_detail_title')}
                        </AppText>

                        <View className="w-full gap-[14px]">
                            <DetailRow
                                label={t('card_center_detail_claim_time')}
                                value={claimTime}
                            />
                            <DetailRow
                                label={t('card_center_detail_expire_time')}
                                value={expireTime}
                            />
                            <DetailRow
                                label={t('card_center_detail_applicable_scenes')}
                                value={applicableScenes}
                            />
                        </View>

                        {detailLines.length > 0 ? (
                            <>
                                <View className="h-[1px] w-full bg-[--color-border-line]" />

                                <View className="w-full gap-[4px]">
                                    {detailLines.map((line, index) => (
                                        <AppText
                                            key={`${line}-${index}`}
                                            useFontForAllLanguages
                                            className="text-[14px] text-[--color-text]"
                                        >
                                            {`${index + 1}、${line}`}
                                        </AppText>
                                    ))}
                                </View>
                            </>
                        ) : null}
                    </ScrollView>
                )}

                <Pressable
                    onPress={handleClosePress}
                    className="min-h-[44px] w-full items-center justify-center rounded-full bg-[--color-background-primary100] px-[24px] py-[9px]"
                >
                    <AppText
                        className="text-[16px] leading-[22px] text-[--color-text]"
                        fontFamily="medium"
                    >
                        {t('card_center_detail_close')}
                    </AppText>
                </Pressable>
            </View>
        </BottomCard>
    )
}
