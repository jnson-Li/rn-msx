import { useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'
import { useSelector } from 'react-redux'

import CloseXIcon from '@/assets/icon/CloseXIcon'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

import useFloatingCollapse from '../hooks/useFloatingCollapse'
import type { FloatingResource } from '../types'
import { resolveResourceIcon } from '../utils/resourceMatching'

/**
 * Tab 页右下角浮窗。纯展示组件，数据与频控由 useFloatingResource 负责。
 *
 * 位置说明：本组件挂在 Tab 页面内部，页面容器本身就是 TabBar 上方的兄弟节点，
 * 所以 bottom: 0 已经是 TabBar 的上沿 —— 不要再叠加 insets.bottom 或 TabBar 高度。
 * 靠右是必须的：中间「交易」Tab 的凸起气泡会顶到底部居中的位置。
 *
 * 收起态是贴着屏幕右边缘的一根 8×58 竖条（设计稿只有左侧两个圆角，右侧是平的，
 * 因为它就贴在屏幕边上）。所以根节点锚在 right: 0，展开态的圆形图标靠 marginRight
 * 撑出 16 的边距，收起时整体右移让位给竖条。
 */

const ICON_SIZE = proportionalScale(58)
const ICON_INSET = proportionalScale(16)
const TAB_WIDTH = proportionalScale(8)
/** 图标要滑出屏幕，位移 = 自身宽度 + 右边距 */
const COLLAPSE_DISTANCE = ICON_SIZE + ICON_INSET
const TRANSITION_MS = 220

const styles = StyleSheet.create({
    root: {
        position: 'absolute',
        right: 0,
        bottom: proportionalVerticalScale(16),
        // Android 上只给 zIndex 会输给设置了 elevation 的兄弟节点，两个都要给
        zIndex: 50,
        elevation: 50,
    },
    iconWrapper: {
        marginRight: ICON_INSET,
    },
    icon: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        borderRadius: ICON_SIZE / 2,
        // Android 上 borderRadius 不会自己裁掉 Image 的内容
        overflow: 'hidden',
    },
    // 圆形图标的右上角是空的，关闭按钮要落在 45° 方向的圆周上，
    // 而不是外接正方形的角上，否则会飘在图标外面
    closeButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: proportionalScale(18),
        height: proportionalScale(18),
        borderRadius: proportionalScale(999),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
    },
    // 收起态：设计稿的 8×58 竖条，只有左侧圆角
    tab: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        width: TAB_WIDTH,
        height: ICON_SIZE,
        borderTopLeftRadius: TAB_WIDTH,
        borderBottomLeftRadius: TAB_WIDTH,
        backgroundColor: '#383838',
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
    const { collapsed, expand } = useFloatingCollapse()

    const progress = useSharedValue(0)

    useEffect(() => {
        progress.value = withTiming(collapsed ? 1 : 0, {
            duration: TRANSITION_MS,
            easing: Easing.out(Easing.quad),
        })
    }, [collapsed, progress])

    const iconStyle = useAnimatedStyle(() => ({
        opacity: 1 - progress.value,
        transform: [{ translateX: progress.value * COLLAPSE_DISTANCE }],
    }))

    const tabStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
        transform: [{ translateX: (1 - progress.value) * TAB_WIDTH }],
    }))

    if (!iconUri) return null

    return (
        <View style={styles.root} pointerEvents="box-none">
            <Animated.View
                style={[styles.iconWrapper, iconStyle]}
                // 收起后图标只是透明，不挡住底下的内容，也不该还能点
                pointerEvents={collapsed ? 'none' : 'auto'}
            >
                <Pressable
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityLabel={resource.name}
                >
                    {/* cover 而不是 contain：非正方形的运营图用 contain 会在圆里留出空白条，
                        圆形就看不出来了，宁可裁边也要把圆填满 */}
                    <Image source={{ uri: iconUri }} style={styles.icon} contentFit="cover" />
                </Pressable>
                <Pressable onPress={onClose} hitSlop={8} style={styles.closeButton}>
                    <CloseXIcon size={proportionalScale(11)} fill="#FFFFFF" />
                </Pressable>
            </Animated.View>

            <Animated.View
                style={[styles.tab, tabStyle]}
                pointerEvents={collapsed ? 'auto' : 'none'}
            >
                {/* 竖条只有 8pt 宽，远低于可点尺寸，靠 hitSlop 撑出来；
                    收起态点击只展开，不跳转，避免误触直接进活动页 */}
                <Pressable
                    onPress={expand}
                    hitSlop={{ top: 8, bottom: 8, left: proportionalScale(36), right: 8 }}
                    style={StyleSheet.absoluteFill}
                    accessibilityRole="button"
                    accessibilityLabel={resource.name}
                />
            </Animated.View>
        </View>
    )
}

export default FloatingResourceWindow
