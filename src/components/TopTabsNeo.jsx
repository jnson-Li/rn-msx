import React, { useState, useRef, useEffect, useCallback } from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    useAnimatedRef,
    scrollTo,
} from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { getAppFontStyle } from './AppText'
const UNDERLINE_DURATION_MS = 200
const TEXT_DURATION_MS = 50

const makeEmptyLayouts = (n) => Array.from({ length: n }, () => ({ x: 0, width: 0 }))

// ── 独立 TabItem，持有自己的 animatedStyle，走 UI 线程立即响应 ──────────────
const TabItem = React.memo(
    ({
        tab,
        index,
        activeIndexSV,
        topTabsText,
        paddingBottom,
        activeColor,
        inactiveColor,
        onPress,
        onContainerLayout,
        onTextLayout,
    }) => {
        const { i18n } = useTranslation()
        const lang = i18n.resolvedLanguage || i18n.language || ''
        const isChinese = lang.startsWith('zh')
        const isEnglish = lang.startsWith('en')
        const TabStyle = getAppFontStyle({
            fontFamily: 'bold',
            useFontForAllLanguages: isChinese && /\d/.test(tab),
            isEnglish,
        })

        const animatedTextStyle = useAnimatedStyle(() => {
            const isActive = activeIndexSV.value === index
            return {
                color: withTiming(isActive ? activeColor : inactiveColor, {
                    duration: TEXT_DURATION_MS,
                }),
            }
        })

        return (
            <Pressable
                onPress={onPress}
                onLayout={onContainerLayout}
                style={{
                    paddingBottom: paddingBottom || 10,
                    paddingLeft: index === 0 ? 0 : 10,
                    paddingRight: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <View collapsable={false} onLayout={onTextLayout}>
                    <Animated.Text className={topTabsText} style={[TabStyle, animatedTextStyle]}>
                        {tab}
                    </Animated.Text>
                </View>
            </Pressable>
        )
    },
)

// ─────────────────────────────────────────────────────────────────────────────

export const TopTabsNeoBar = ({
    tabs = [],
    activeIndex = 0,
    onChange,
    shouldAnimate = true,
    underLine = true,
    paddingBottom = 0,
    border = 'none',
    className = '',
    topTabsText = 'text-[18px]',
    rightChildren,
}) => {
    const theme = useSelector((state) => state.user.theme)

    const activeColor = theme === 'light' ? '#000000' : '#ffffff'
    const inactiveColor = theme === 'light' ? '#999999' : '#555555'

    const containerLayoutsRef = useRef(makeEmptyLayouts(tabs.length))
    const textLayoutsRef = useRef(makeEmptyLayouts(tabs.length))
    const initializedRef = useRef(false)
    const activeIndexRef = useRef(activeIndex)
    activeIndexRef.current = activeIndex

    // tab 数量变化时同步重置
    const prevTabsLengthRef = useRef(tabs.length)
    if (prevTabsLengthRef.current !== tabs.length) {
        containerLayoutsRef.current = makeEmptyLayouts(tabs.length)
        textLayoutsRef.current = makeEmptyLayouts(tabs.length)
        prevTabsLengthRef.current = tabs.length
        initializedRef.current = false
    }

    const underlineLeft = useSharedValue(0)
    const underlineWidth = useSharedValue(0)
    // activeIndexSV 驱动文字颜色，走 UI 线程，点击即时高亮
    const activeIndexSV = useSharedValue(activeIndex)
    const scrollRef = useAnimatedRef()

    const applyUnderline = useCallback(
        (index, animate) => {
            const c = containerLayoutsRef.current[index]
            const t = textLayoutsRef.current[index]
            if (!c || !t || !(t.width > 0)) return false
            const x = c.x + t.x
            const w = t.width
            if (animate) {
                underlineLeft.value = withTiming(x, { duration: UNDERLINE_DURATION_MS })
                underlineWidth.value = withTiming(w, { duration: UNDERLINE_DURATION_MS })
            } else {
                underlineLeft.value = x
                underlineWidth.value = w
            }
            return true
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [],
    )

    // 点击：UI 线程立即更新文字色 + 下划线动画，最后通知 React 更新内容
    const handlePress = useCallback(
        (index) => {
            activeIndexSV.value = index // 文字颜色立即变，UI 线程
            applyUnderline(index, shouldAnimate) // 下划线立即开始动画
            const cx = containerLayoutsRef.current[index]?.x ?? 0
            scrollTo(scrollRef, Math.max(cx - 40, 0), 0, true)
            onChange?.(index) // React 更新内容（稍后）
        },
        [onChange, applyUnderline, shouldAnimate, scrollRef, activeIndexSV],
    )

    // 外部 activeIndex 变化（非点击）时同步
    useEffect(() => {
        activeIndexSV.value = activeIndex
        const animate = initializedRef.current && shouldAnimate
        applyUnderline(activeIndex, animate)
        const cx = containerLayoutsRef.current[activeIndex]?.x ?? 0
        scrollTo(scrollRef, Math.max(cx - 40, 0), 0, initializedRef.current)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeIndex])

    const underlineStyle = useAnimatedStyle(() => ({
        position: 'absolute',
        bottom: 0,
        left: underlineLeft.value,
        width: underlineWidth.value,
        fontWeight: '600',
        height: 1.8,
    }))

    const underlineColor = theme === 'light' ? '#000' : '#fff'

    return (
        <View
            className={`flex-row items-center justify-between${
                border === 'full' ? ' border-b border-[--color-background-primary100]' : ''
            } ${className}`}
        >
            <Animated.ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                    styles.contentContainer,
                    { paddingVertical: paddingBottom || 10 },
                ]}
                className={`relative ${border === 'partial' ? 'border-b border-[--color-background-primary100]' : ''}`}
            >
                {tabs.map((tab, index) => (
                    <TabItem
                        key={index}
                        tab={tab}
                        index={index}
                        activeIndexSV={activeIndexSV}
                        topTabsText={topTabsText}
                        paddingBottom={paddingBottom}
                        activeColor={activeColor}
                        inactiveColor={inactiveColor}
                        onPress={() => handlePress(index)}
                        onContainerLayout={(e) => {
                            const { x, width } = e.nativeEvent.layout
                            containerLayoutsRef.current[index] = { x, width }
                            if (index === activeIndexRef.current && !initializedRef.current) {
                                applyUnderline(activeIndexRef.current, false)
                            }
                        }}
                        onTextLayout={(e) => {
                            const { x, width } = e.nativeEvent.layout
                            textLayoutsRef.current[index] = { x, width }
                            if (index === activeIndexRef.current) {
                                const ok = applyUnderline(activeIndexRef.current, false)
                                if (ok) initializedRef.current = true
                            }
                        }}
                    />
                ))}
                {underLine && (
                    <Animated.View style={[underlineStyle, { backgroundColor: underlineColor }]} />
                )}
            </Animated.ScrollView>
            {rightChildren && <>{rightChildren}</>}
        </View>
    )
}

const TopTabsNeo = ({
    tabs = [],
    children = [],
    initial = 0,
    rightChildren,
    onChange,
    shouldAnimate = true,
    underLine = true,
    paddingBottom = 0,
    border = 'none',
    keepMounted = false,
    ...props
}) => {
    const [activeIndex, setActiveIndex] = useState(Math.min(initial, tabs.length - 1))

    const handlePress = useCallback(
        (index) => {
            setActiveIndex(index)
            onChange?.(index)
        },
        [onChange],
    )

    return (
        <>
            <TopTabsNeoBar
                tabs={tabs}
                activeIndex={activeIndex}
                onChange={handlePress}
                shouldAnimate={shouldAnimate}
                underLine={underLine}
                paddingBottom={paddingBottom}
                border={border}
                className={props.className || ''}
                topTabsText={props.topTabsText || 'text-[18px]'}
                rightChildren={rightChildren}
            />
            <View style={{ flex: 1, marginTop: 16 }}>
                {keepMounted
                    ? React.Children.map(React.Children.toArray(children), (child, index) => (
                          <View
                              key={index}
                              collapsable={false}
                              pointerEvents={index === activeIndex ? 'auto' : 'none'}
                              style={[
                                  { width: '100%' },
                                  index === activeIndex
                                      ? { flex: 1 }
                                      : { height: 0, overflow: 'hidden' },
                              ]}
                          >
                              {child}
                          </View>
                      ))
                    : React.Children.toArray(children)[activeIndex] || null}
            </View>
        </>
    )
}

const styles = StyleSheet.create({
    contentContainer: {
        paddingVertical: 8,
        paddingLeft: 0,
        flexDirection: 'row',
        alignItems: 'center',
    },
})

export default TopTabsNeo
