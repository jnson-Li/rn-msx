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
 *
 * 3️ 有 snapPoints + scrollEnabled = false
 *     使用 BottomSheetView
 *     固定高度，不可滚动
 *
 */

import React, { useCallback, useRef, useMemo, forwardRef, useImperativeHandle } from 'react'
import {
    BottomSheetModal,
    BottomSheetBackdrop,
    BottomSheetScrollView,
    BottomSheetView,
} from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { Dimensions, View } from 'react-native'
import { useSelector } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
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
        },
        ref,
    ) => {
        const bottomSheetRef = useRef(null)
        const theme = useSelector((state) => state.user.theme)
        // 用 ref 避免 setState 触发的重渲染与 present/dismiss 竞态（同一帧内多次 open 时 state 可能不可靠）
        const isAnimatingRef = useRef(false)
        const insets = useSafeAreaInsets()
        const screenHeight = Dimensions.get('window').height
        const keyboardHeight = useSelector((state) => state.globle.keyboardHeight)

        const finalSnapPoints = useMemo(() => {
            return snapPoints.map((point) => {
                if (typeof point === 'string' && point.includes('%')) {
                    const basePercent = parseFloat(point) / 100
                    const extraPercent = keyboardHeight / screenHeight
                    return `${(basePercent + extraPercent) * 100}%`
                }
                if (typeof point === 'number') {
                    return point + keyboardHeight
                }
                return point
            })
        }, [snapPoints, keyboardHeight])

        useImperativeHandle(ref, () => ({
            open: () => {
                if (isAnimatingRef.current) return
                isAnimatingRef.current = true
                bottomSheetRef.current?.present()
                setTimeout(() => {
                    isAnimatingRef.current = false
                }, 300)
            },
            close: () => {
                if (isAnimatingRef.current) return
                isAnimatingRef.current = true
                bottomSheetRef.current?.dismiss()
                setTimeout(() => {
                    isAnimatingRef.current = false
                }, 300)
            },
        }))

        const handleSheetChanges = useCallback(
            (index) => {
                if (handleChanges) {
                    handleChanges(index >= 0, index)
                }
            },
            [handleChanges],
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
                maxDynamicContentSize={screenHeight - insets.top - 20}
                keyboardBehavior="interactive"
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
                    <BottomSheetScrollView
                        contentContainerStyle={{
                            paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20,
                        }}
                    >
                        {children}
                    </BottomSheetScrollView>
                ) : (
                    <BottomSheetView
                        style={{ paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20 }}
                    >
                        {children}
                    </BottomSheetView>
                )}
            </BottomSheetModal>
        )
    },
)

export default BottomCard
