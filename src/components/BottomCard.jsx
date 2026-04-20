/**
 * BottomSheet使用：
 *
 * 1️ 有 snapPoints + scrollEnabled = true
 *     使用 BottomSheetScrollView
 *     固定高度，内容可滚动
 *
 * 2️ 无 snapPoints（动态高度）
 *     使用 BottomSheetView
 *     根据内容自动撑开高度（useBottomSheetDynamicSnapPoints）
 *     不需要滚动容器
 *     键盘弹出时底部 padding 随键盘高度实时增加，弹窗自动上移（帧级同步）
 *
 * 3️ 有 snapPoints + scrollEnabled = false
 *     使用 BottomSheetView
 *     固定高度，不可滚动
 *
 */

import React, {
    useCallback,
    useRef,
    useMemo,
    forwardRef,
    useImperativeHandle,
    useEffect,
} from 'react'
import Animated, { useSharedValue, withTiming, useAnimatedStyle } from 'react-native-reanimated'
import {
    BottomSheetModal,
    BottomSheetBackdrop,
    BottomSheetScrollView,
    BottomSheetView,
} from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { Dimensions, Keyboard, Platform, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { proportStyles } from '@/styles/proportStyles'
const BottomCard = forwardRef(
    (
        {
            snapPoints = [],
            clickisable = true,
            children,
            handleChanges,
            scrollEnabled = true,
            enableContentPanningGesture = true,
            enableDynamicSizing = true,
            keyboardBehavior = 'interactive',
        },
        ref,
    ) => {
        const bottomSheetRef = useRef(null)
        const theme = useSelector((state) => state.user.theme)
        // 标记当前弹窗是否处于打开状态（index >= 0）
        const isOpenRef = useRef(false)
        // 标记当前是否在执行 present/dismiss 过渡动画
        const isAnimatingRef = useRef(false)
        // 过渡期间缓存“下一步动作”，避免快速点击导致请求被吞
        const pendingActionRef = useRef(null)
        const insets = useSafeAreaInsets()
        const screenHeight = Dimensions.get('window').height
        const keyboardHeight = useSelector((state) => state.globle.keyboardHeight)

        const maxHeight = screenHeight - insets.top - 20
        const bottomPadding = insets.bottom > 0 ? insets.bottom + 20 : 20

        // 帧级键盘高度，用于动态高度弹窗的底部 padding 动画
        const keyboardHeightAnim = useSharedValue(0)
        useEffect(() => {
            const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
            const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
            const showSub = Keyboard.addListener(showEvent, (e) => {
                keyboardHeightAnim.value = withTiming(e.endCoordinates.height, {
                    duration: Platform.OS === 'ios' ? (e.duration ?? 250) : 150,
                })
            })
            const hideSub = Keyboard.addListener(hideEvent, () => {
                keyboardHeightAnim.value = withTiming(0, {
                    duration: Platform.OS === 'ios' ? 250 : 150,
                })
            })
            return () => {
                showSub.remove()
                hideSub.remove()
            }
        }, [])
        const keyboardPaddingStyle = useAnimatedStyle(() => ({
            paddingBottom: keyboardHeightAnim.value + bottomPadding,
        }))

        // 有 snapPoints 时，通过 Redux keyboardHeight 整体抬高弹窗
        const finalSnapPoints = useMemo(() => {
            return snapPoints.map((point) => {
                if (typeof point === 'string' && point.includes('%')) {
                    const basePercent = parseFloat(point) / 100
                    const extraPercent = keyboardHeight / screenHeight
                    const total = (basePercent + extraPercent) * 100
                    return `${Math.min(total, (maxHeight / screenHeight) * 100)}%`
                }
                if (typeof point === 'number') {
                    return Math.min(point + keyboardHeight, maxHeight)
                }
                return point
            })
        }, [snapPoints, keyboardHeight, maxHeight])

        const runPendingAction = useCallback(() => {
            const action = pendingActionRef.current
            if (!action) return
            pendingActionRef.current = null

            if (action === 'open') {
                // 关闭完成后再打开，保证“先关后开”
                if (!isOpenRef.current) {
                    isAnimatingRef.current = true
                    bottomSheetRef.current?.present()
                }
                return
            }

            if (action === 'close' && isOpenRef.current) {
                isAnimatingRef.current = true
                bottomSheetRef.current?.dismiss()
            }
        }, [])

        useImperativeHandle(ref, () => ({
            open: () => {
                // 动画中先排队，等状态稳定后再执行
                if (isAnimatingRef.current) {
                    pendingActionRef.current = 'open'
                    return
                }

                // 已打开时，先关闭再打开，
                if (isOpenRef.current) {
                    pendingActionRef.current = 'open'
                    isAnimatingRef.current = true
                    bottomSheetRef.current?.dismiss()
                    return
                }

                isAnimatingRef.current = true
                bottomSheetRef.current?.present()
            },
            close: () => {
                // 动画中先排队，等状态稳定后再执行
                if (isAnimatingRef.current) {
                    pendingActionRef.current = 'close'
                    return
                }

                if (!isOpenRef.current) return

                isAnimatingRef.current = true
                bottomSheetRef.current?.dismiss()
            },
        }))

        const handleSheetChanges = useCallback(
            (index) => {
                isOpenRef.current = index >= 0
                // 以 BottomSheet 实际状态作为动画完成信号，避免固定 300ms 带来的时序问题
                isAnimatingRef.current = false
                runPendingAction()

                if (handleChanges) {
                    handleChanges(index >= 0, index)
                }
            },
            [handleChanges, runPendingAction],
        )

        const renderBackdrop = useCallback(
            (props) => (
                <BottomSheetBackdrop
                    {...props}
                    style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                    }}
                    disappearsOnIndex={-1}
                    appearsOnIndex={0}
                    pressBehavior={clickisable ? 'close' : 'none'}
                    opacity={theme === 'dark' ? 1 : 0.3}
                />
            ),
            [clickisable],
        )

        return (
            <BottomSheetModal
                ref={bottomSheetRef}
                onChange={handleSheetChanges}
                {...(finalSnapPoints.length > 0 && { snapPoints: finalSnapPoints })}
                enablePanDownToClose={true}
                enableContentPanningGesture={enableContentPanningGesture}
                enableDynamicSizing={enableDynamicSizing}
                maxDynamicContentSize={maxHeight}
                keyboardBehavior={keyboardBehavior}
                keyboardBlurBehavior="restore"
                handleIndicatorStyle={{
                    backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.3)' : '#D9D9D9',
                }}
                backgroundStyle={{
                    backgroundColor: theme === 'dark' ? '#141415' : '#ffffff',
                    borderRadius: 25,
                }}
                backdropComponent={renderBackdrop}
                onDismiss={() => {
                    // 某些关闭路径可能不会走到期望的 index 变化，这里兜底释放动画锁并补执行排队动作
                    isOpenRef.current = false
                    isAnimatingRef.current = false
                    runPendingAction()
                }}
            >
                {finalSnapPoints.length > 0 && scrollEnabled ? (
                    // 固定高度 + 可滚动
                    <BottomSheetScrollView contentContainerStyle={{ paddingBottom: bottomPadding }}>
                        <View style={[proportStyles.ph20, proportStyles.pt4]}>{children}</View>
                    </BottomSheetScrollView>
                ) : finalSnapPoints.length > 0 ? (
                    // 固定高度 + 不可滚动
                    <BottomSheetView style={{ paddingBottom: bottomPadding }}>
                        <View style={[proportStyles.ph20, proportStyles.pt4]}>{children}</View>
                    </BottomSheetView>
                ) : (
                    // 动态高度：底部 padding 跟随键盘实时变化，弹窗自动上移
                    <BottomSheetView>
                        <Animated.View style={keyboardPaddingStyle}>
                            <View style={[proportStyles.ph20, proportStyles.pt4]}>{children}</View>
                        </Animated.View>
                    </BottomSheetView>
                )}
            </BottomSheetModal>
        )
    },
)

export default BottomCard
