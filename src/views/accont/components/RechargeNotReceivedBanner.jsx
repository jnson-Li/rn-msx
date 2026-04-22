import { memo } from 'react'
import { View, Pressable, ActivityIndicator } from 'react-native'
import AppText from '@/components/AppText'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { Tips } from '@/assets/icon'
import { proportStyles } from '@/styles/proportStyles'
import { jsTheme } from '@/theme/jstheme'
import { refreshLoginTime } from '@/api/xcard'
/**
 * RechargeNotReceivedBanner
 *
 * Props:
 *   onRefresh?: () => void  — 点击"刷新"按钮的回调
 *   refreshing?: boolean    — 是否显示 loading 状态
 */
const RechargeNotReceivedBanner = memo(({ onRefresh, refreshing = false }) => {
    const { t } = useTranslation()
    const theme = useSelector((state) => state.user.theme)
    const iconSize14 = proportStyles.w14.width
    const indicatorColor = jsTheme[theme]?.bgColor ?? '#ffffff'
    const fillColor = theme === 'light' ? '#000' : '#fff'

    const handleRefresh = () => {
        refreshLoginTime({}).catch((err) => {
            console.log('刷新登录时间失败', err)
        })
        if (!refreshing && onRefresh) {
            onRefresh()
        }
    }

    return (
        <View
            style={[proportStyles.mb24, proportStyles.mt16, proportStyles.p12, proportStyles.br8]}
            className="flex-row items-center justify-between border border-[--color-border-line] bg-[--color-border-header]"
        >
            <View
                className="flex-row items-center flex-1"
                style={[proportStyles.gap8, { marginRight: 8 }]}
            >
                <Tips size={proportStyles.w14.width} fill={fillColor} />
                <AppText
                    fontFamily="medium"
                    style={[proportStyles.fs12, { flexShrink: 1 }]}
                    className="font-[500] leading-normal text-[--color-text]"
                >
                    {t('xcard_recharge_not_received')}
                </AppText>
            </View>
            <Pressable
                style={[
                    proportStyles.h24,
                    proportStyles.br24,
                    proportStyles.ph12,
                    { flexShrink: 0, opacity: refreshing ? 0.6 : 1 },
                ]}
                className="bg-[--color-text] flex-row items-center justify-center"
                onPress={handleRefresh}
                disabled={refreshing}
            >
                {refreshing ? (
                    <ActivityIndicator size={12} color={indicatorColor} />
                ) : (
                    <AppText
                        fontFamily="medium"
                        style={[proportStyles.fs12]}
                        className="font-[600] leading-normal text-[--bg-color]"
                    >
                        {t('recharge_refresh')}
                    </AppText>
                )}
            </Pressable>
        </View>
    )
})

export default RechargeNotReceivedBanner
