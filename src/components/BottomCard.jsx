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
            handleAnimate,
            handleDismiss,
            scrollEnabled = true,
            enableContentPanningGesture = true,
            enableDynamicSizing = true,
            keyboardBehavior = 'interactive',
            stackBehavior = 'replace',
            name,
            themeOverride,
        },
        ref,
    ) => {
        const bottomSheetRef = useRef(null)
        const appTheme = useSelector((state) => state.user.theme)
        const theme = themeOverride ?? appTheme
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

        useImperativeHandle(ref, () => ({
            open: () => {
                bottomSheetRef.current?.present()
            },
            close: () => {
                Keyboard.dismiss()
                bottomSheetRef.current?.dismiss()
            },
        }))

        const handleSheetChanges = useCallback(
            (index) => {
                if (index === -1) {
                    Keyboard.dismiss()
                }
                if (handleChanges) {
                    handleChanges(index >= 0, index)
                }
            },
            [handleChanges],
        )

        const handleSheetAnimate = useCallback(
            (_fromIndex, toIndex) => {
                if (handleAnimate) {
                    handleAnimate(toIndex >= 0, toIndex)
                }
            },
            [handleAnimate],
        )

        const handleSheetDismiss = useCallback(() => {
            Keyboard.dismiss()
            if (handleDismiss) {
                handleDismiss(false, -1)
            }
        }, [handleDismiss])

        const handleBackdropPress = useCallback(() => {
            Keyboard.dismiss()
            requestAnimationFrame(() => {
                bottomSheetRef.current?.dismiss()
            })
        }, [])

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
                    onPress={clickisable ? handleBackdropPress : undefined}
                    opacity={theme === 'dark' ? 1 : 0.3}
                />
            ),
            [clickisable, handleBackdropPress, theme],
        )

        return (
            <BottomSheetModal
                ref={bottomSheetRef}
                name={name}
                stackBehavior={stackBehavior}
                enableDismissOnClose={true}
                onChange={handleSheetChanges}
                onAnimate={handleSheetAnimate}
                onDismiss={handleSheetDismiss}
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
            >
                {finalSnapPoints.length > 0 && scrollEnabled ? (
                    // 固定高度 + 可滚动
                    <BottomSheetScrollView contentContainerStyle={{ paddingBottom: bottomPadding }}>
                        <View style={[proportStyles.ph20, proportStyles.pt4]}>{children}</View>
                    </BottomSheetScrollView>
                ) : finalSnapPoints.length > 0 ? (
                    // 固定高度 + 不可滚动
                    <BottomSheetView style={{ flex: 1, paddingBottom: bottomPadding }}>
                        <View style={[proportStyles.ph20, proportStyles.pt4, { flex: 1 }]}>
                            {children}
                        </View>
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
