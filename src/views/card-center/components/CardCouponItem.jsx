import { useMemo } from 'react'
import { Pressable, View } from 'react-native'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import { ImageBackground } from '@/components/ui/image-background'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import { Tips } from '@/assets/icon'
import { jsTheme } from '@/theme/jstheme'
import { truncateDecimalTrimZero } from '@/utils/utils'
import { CARD_STATUS } from '../hooks/useCardCouponList'
import { resolveCardTypeLabel } from '../utils/resolveCardTypeLabel'
import { resolveSourceLabel } from '../utils/resolveSourceLabel'
import notCollectBg from '@/assets/images/card/notCollect.png'
import collectedBg from '@/assets/images/card/collected.png'
import notCollectDarkBg from '@/assets/images/card/notCollect_dark.png'
import collectedDarkBg from '@/assets/images/card/collected_dark.png'

const RIGHT_PANEL_ACTIVE = {
    amountTextClass: 'text-[#000000]',
    symbolTextClass: 'text-[#4e4e4e]',
}

const STATUS_STYLE = {
    [CARD_STATUS.TO_ACTIVATE]: {
        actionLabelKey: 'card_center_activate_btn',
        actionBtnClass: 'bg-[#000000]',
        actionTextClass: 'text-[#FFFFFF]',
        disabled: false,
        isExpired: false,
    },
    [CARD_STATUS.USABLE]: {
        actionLabelKey: 'card_center_to_use',
        actionBtnClass: 'bg-[#FFFFFF]',
        actionTextClass: 'text-[#000000]',
        disabled: false,
        isExpired: false,
    },
    [CARD_STATUS.EXPIRED]: {
        actionLabelKey: 'card_center_expired_btn',
        actionBtnClass: 'bg-[--color-text-placeholder]',
        actionTextClass: 'text-[--color-text-subtle-weak]',
        disabled: true,
        isExpired: true,
    },
    [CARD_STATUS.DISTRIBUTE_FAILED]: {
        actionLabelKey: 'card_center_distribute_failed_btn',
        actionBtnClass: 'bg-[--color-text-placeholder]',
        actionTextClass: 'text-[--color-text-subtle-weak]',
        disabled: true,
        isExpired: true,
    },
}

const formatTimestamp = (value) => {
    const num = Number(value)
    if (!value || Number.isNaN(num) || num <= 0) return '--'
    const ms = num < 1e12 ? num * 1000 : num
    const parsed = dayjs(ms)
    return parsed.isValid() ? parsed.format('YYYY-MM-DD HH:mm') : '--'
}

const formatFaceValue = (value) => {
    const num = Number(value)
    if (value === null || value === undefined || value === '' || Number.isNaN(num)) {
        return '--'
    }
    return truncateDecimalTrimZero(num, 2, true) || '0'
}

export default function CardCouponItem({ item, onPressAction, onPressInfo }) {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const isDark = theme === 'dark'

    const config = STATUS_STYLE[item.status] ?? {
        actionLabelKey: 'card_center_expired_btn',
        actionBtnClass: 'bg-[--color-text-placeholder]',
        actionTextClass: 'text-[--color-text-subtle-weak]',
        disabled: true,
        isExpired: true,
    }

    const backgroundSource = useMemo(() => {
        if (config.isExpired) {
            return isDark ? collectedDarkBg : collectedBg
        }
        return isDark ? notCollectDarkBg : notCollectBg
    }, [config.isExpired, isDark])

    const tipsFill = isDark ? jsTheme.dark.colorIconSubtle : jsTheme.light.colorIconSubtle

    const amountTextClass = config.isExpired
        ? 'text-[--color-text-subtle-weak]'
        : RIGHT_PANEL_ACTIVE.amountTextClass

    const symbolTextClass = config.isExpired
        ? 'text-[--color-text-subtle-weak]'
        : RIGHT_PANEL_ACTIVE.symbolTextClass

    const cardTypeLabel = resolveCardTypeLabel(item, t)
    const sourceLabel = resolveSourceLabel(item, t)

    return (
        <ImageBackground
            source={backgroundSource}
            className="mb-[12px] h-[104px] overflow-hidden rounded-[12px]"
            resizeMode="stretch"
        >
            <View className="h-[104px] flex-row items-center">
                <View className="h-[104px] flex-1 justify-between px-[14px] py-[12px]">
                    <View className="gap-[4px]">
                        <View className="w-[90%] flex-row items-start gap-[4px]">
                            <AppText
                                className="text-[14px] leading-[20px] text-[--color-text]"
                                fontFamily="medium"
                                numberOfLines={2}
                            >
                                {cardTypeLabel}
                            </AppText>
                            <Pressable
                                hitSlop={8}
                                className="mt-1"
                                onPress={() => onPressInfo?.(item)}
                            >
                                <Tips size={12} fill={tipsFill} />
                            </Pressable>
                        </View>

                        <View className="self-start rounded-[4px] border border-[--color-text-disabled] px-[4px]">
                            <AppText
                                className="text-[10px] text-[--color-text]"
                                fontFamily="regular"
                            >
                                {sourceLabel}
                            </AppText>
                        </View>
                    </View>

                    <View className="h-[19px] flex-row items-center gap-[4px]">
                        <AppText
                            className="text-[12px] text-[--color-text-subtle]"
                            fontFamily="regular"
                        >
                            {t('card_center_validity_label')}
                        </AppText>
                        <AppText
                            className="text-[12px] mt-[2px] text-[--color-text]"
                            useFontForAllLanguages
                        >
                            {formatTimestamp(item.expireAt)}
                        </AppText>
                    </View>
                </View>

                <View className="h-[104px] w-[136px] items-center justify-center px-[18px] py-[12px]">
                    <View className="h-full w-[90px] items-center justify-between">
                        <View className="items-center">
                            <AppText
                                className={`text-[20px] leading-8 ${amountTextClass}`}
                                fontFamily="semibold"
                                useFontForAllLanguages
                            >
                                {formatFaceValue(item.faceValue)}
                            </AppText>
                            {item.benefitText ? (
                                <AppText
                                    className={`text-[12px] ${symbolTextClass}`}
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    USDT
                                </AppText>
                            ) : null}
                        </View>

                        <Pressable
                            disabled={config.disabled}
                            onPress={() => onPressAction?.(item)}
                            className={`min-h-[32px] w-[90px] items-center justify-center rounded-full px-[16px] ${config.actionBtnClass}`}
                        >
                            <AppText
                                className={`text-[14px] leading-[20px] ${config.actionTextClass}`}
                                fontFamily="medium"
                            >
                                {t(config.actionLabelKey)}
                            </AppText>
                        </Pressable>
                    </View>
                </View>
            </View>
        </ImageBackground>
    )
}
