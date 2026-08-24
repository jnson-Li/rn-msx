import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'

import CloseXIcon from '@/assets/icon/CloseXIcon'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

import type { FloatingResource } from '../types'
import { resolveResourceIcon } from '../utils/resourceMatching'

/**
 * 首页右下角浮窗。纯展示组件，数据与频控由 useFloatingResource 负责。
 *
 * 位置说明：本组件挂在 Tab 页面内部，页面容器本身就是 TabBar 上方的兄弟节点，
 * 所以 bottom: 0 已经是 TabBar 的上沿 —— 不要再叠加 insets.bottom 或 TabBar 高度。
 * 靠右是必须的：中间「交易」Tab 的凸起气泡会顶到底部居中的位置。
 */

const styles = StyleSheet.create({
    root: {
        position: 'absolute',
        right: proportionalScale(16),
        bottom: proportionalVerticalScale(16),
        // Android 上只给 zIndex 会输给设置了 elevation 的兄弟节点，两个都要给
        zIndex: 50,
        elevation: 50,
    },
    icon: {
        width: proportionalScale(56),
        height: proportionalScale(56),
    },
    closeButton: {
        position: 'absolute',
        top: -proportionalScale(4),
        right: -proportionalScale(4),
        width: proportionalScale(18),
        height: proportionalScale(18),
        borderRadius: proportionalScale(999),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
})

interface FloatingResourceWindowProps {
    resource: FloatingResource
    onPress: () => void
    onClose: () => void
}

const FloatingResourceWindow = ({ resource, onPress, onClose }: FloatingResourceWindowProps) => {
    const { i18n } = useTranslation()
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)
    const iconUri = resolveResourceIcon(resource, theme === 'dark', i18n.language)

    if (!iconUri) return null

    return (
        <View style={styles.root}>
            <Pressable
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={resource.name}
            >
                <Image source={{ uri: iconUri }} style={styles.icon} contentFit="contain" />
            </Pressable>
            <Pressable onPress={onClose} hitSlop={8} style={styles.closeButton}>
                <CloseXIcon size={proportionalScale(11)} fill="#FFFFFF" />
            </Pressable>
        </View>
    )
}

export default FloatingResourceWindow
