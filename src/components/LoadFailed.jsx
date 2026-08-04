import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import AppText from '@/components/AppText'
import AppButton from '@/components/AppButton'
import NetworkError from '@/assets/icon/NetworkError'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

// 通用加载失败视图：插图 + 加载失败标题 + 描述 + 重新加载按钮（样式沿用行情列表/详情页的失败态）
export default function LoadFailed({ onRetry, retrying = false }) {
    const { t } = useTranslation()

    return (
        <View className="flex-1 items-center justify-center">
            <NetworkError size={proportionalScale(112)} />
            <AppText
                style={styles.title}
                className="text-center text-[--color-text]"
                fontFamily="regular"
            >
                {t('market_list_error_title')}
            </AppText>
            <AppText
                style={styles.desc}
                className="text-center text-[--color-text-subtle]"
                fontFamily="regular"
            >
                {t('market_list_error_network_retry')}
            </AppText>
            <AppButton
                type="gray"
                disabled={retrying}
                className="rounded-full"
                style={styles.retryButton}
                textStyle={styles.retryButtonText}
                onPress={onRetry}
            >
                {retrying ? '...' : t('commonall_btn_reload')}
            </AppButton>
        </View>
    )
}

const styles = StyleSheet.create({
    title: {
        marginTop: proportionalVerticalScale(20),
        fontSize: proportionalFontScale(16),
        lineHeight: proportionalFontScale(22),
    },
    desc: {
        marginTop: proportionalVerticalScale(8),
        fontSize: proportionalFontScale(12),
        lineHeight: proportionalVerticalScale(18),
    },
    retryButton: {
        minWidth: proportionalScale(132),
        height: proportionalVerticalScale(40),
        marginTop: proportionalVerticalScale(24),
        justifyContent: 'center',
    },
    retryButtonText: {
        fontSize: proportionalFontScale(14),
        fontWeight: '500',
    },
})
