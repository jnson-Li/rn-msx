import { memo } from 'react'
import { View, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { RightArrow3 } from '@/assets/icon'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'

// TODO: 接口就绪后移除 mock，改由 props.items 传入真实数据
const MOCK_ITEMS = [
    { id: '1', title: 'RWA 充值 380 APPL.M', status: 'processing' },
    { id: '2', title: 'RWA 充值 380 APPL.M', status: 'completed' },
]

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
            disabled={!onPress}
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
                    fontFamily="medium"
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

/**
 * 充值状态列表
 *
 * @param {object} props
 * @param {Array<{ id: string, title: string, status: 'processing' | 'completed' | 'failed' }>} [props.items]
 * @param {(item: object) => void} [props.onItemPress]
 */
const RecentRechargeStatus = memo(({ items = MOCK_ITEMS, onItemPress }) => {
    if (!items?.length) return null

    return (
        <View className="flex-col" style={[proportStyles.gap12, proportStyles.mb24]}>
            {items.map((item) => (
                <RechargeStatusItem
                    key={item.id}
                    title={item.title}
                    status={item.status}
                    onPress={onItemPress ? () => onItemPress(item) : undefined}
                />
            ))}
        </View>
    )
})

export default RecentRechargeStatus
