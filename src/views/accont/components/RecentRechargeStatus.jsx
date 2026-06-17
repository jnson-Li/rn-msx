import { memo } from 'react'
import { View, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { RightArrow3 } from '@/assets/icon'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { useRechargeNotice } from '../hooks/useRechargeNotice'

const RechargeStatusItem = memo(({ title, status = 'processing', onPress }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const palette = jsTheme[theme]

    const statusConfig = {
        processing: {
            color: theme === 'dark' ? palette.colorTextWarning : '#F6A623',
            text: t('processing'),
        },
        completed: {
            color: palette.colorTextUp,
            text: t('swaptrade_order_status_succeed'),
        },
        failed: {
            color: palette.colorTextError,
            text: t('okd_upload_list_failed'),
        },
    }

    const { color, text } = statusConfig[status] ?? statusConfig.processing

    return (
        <Pressable
            className="flex-row items-center justify-between border border-[--color-border-line]"
            style={[proportStyles.ph10, proportStyles.pv12, proportStyles.br10]}
            onPress={onPress}
        >
            <AppText
                fontFamily="medium"
                className="flex-1 font-[500] text-[--color-text]"
                style={proportStyles.fs14}
                numberOfLines={1}
                useFontForAllLanguages
            >
                {title}
            </AppText>
            <View className="flex-row items-center" style={proportStyles.gap4}>
                <AppText
                    fontFamily="regular"
                    className="font-[500]"
                    style={[proportStyles.fs12, { color }]}
                    useFontForAllLanguages
                >
                    {text}
                </AppText>
                <RightArrow3 size={proportStyles.w16.width} fill={palette.colorTextDisabled} />
            </View>
        </Pressable>
    )
})

const RecentRechargeStatus = memo(() => {
    const { displayItems, handleItemPress } = useRechargeNotice()

    if (!displayItems.length) return null

    return (
        <View className="flex-col" style={[proportStyles.gap12, proportStyles.mb24]}>
            {displayItems.map((item) => (
                <RechargeStatusItem
                    key={item.id}
                    title={item.title}
                    status={item.status}
                    onPress={() => handleItemPress(item)}
                />
            ))}
        </View>
    )
})

export default RecentRechargeStatus
