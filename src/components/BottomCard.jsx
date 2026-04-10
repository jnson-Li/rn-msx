import React, {
    useCallback,
    useRef,
    useState,
    useMemo,
    forwardRef,
    useImperativeHandle,
    useEffect,
} from 'react'
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet'
import { jsTheme } from '@/theme/jstheme'
import { Dimensions, View } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
const BottomCard = forwardRef(
    (
        {
            snapPoints,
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
        const [isAnimating, setIsAnimating] = useState(false)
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
                if (isAnimating) return
                setIsAnimating(true)
                bottomSheetRef.current?.present()
                setTimeout(() => setIsAnimating(false), 300)
            },
            close: () => {
                if (isAnimating) return
                setIsAnimating(true)
                bottomSheetRef.current?.dismiss()
                setTimeout(() => setIsAnimating(false), 300)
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
                snapPoints={finalSnapPoints}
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
                {scrollEnabled ? (
                    <BottomSheetScrollView
                        contentContainerStyle={{
                            paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20,
                        }}
                    >
                        {children}
                    </BottomSheetScrollView>
                ) : (
                    <View style={{ paddingBottom: insets.bottom > 0 ? insets.bottom + 20 : 20 }}>
                        {children}
                    </View>
                )}
            </BottomSheetModal>
        )
    },
)

export default BottomCard

// import React, { useCallback, useRef, useState, forwardRef, useImperativeHandle } from 'react'
// import {
//     Actionsheet,
//     ActionsheetContent,
//     ActionsheetDragIndicator,
//     ActionsheetDragIndicatorWrapper,
//     ActionsheetBackdrop,
//     ActionsheetScrollView,
// } from '@/components/ui/actionsheet'
// import { View } from 'react-native'
// import { useSelector } from 'react-redux'
// import { useSafeAreaInsets } from 'react-native-safe-area-context'

// const BottomCard = forwardRef(
//     (
//         {
//             snapPoints, // kept for API compatibility, not used by Actionsheet
//             clickisable = true,
//             children,
//             handleChanges,
//             scrollEnabled = true,
//             enableContentPanningGesture = true,
//         },
//         ref,
//     ) => {
//         const [isOpen, setIsOpen] = useState(false)
//         const [isAnimating, setIsAnimating] = useState(false)
//         const theme = useSelector((state) => state.user.theme)
//         const insets = useSafeAreaInsets()
//         const keyboardHeight = useSelector((state) => state.globle.keyboardHeight)

//         const isDark = theme === 'dark'

//         const triggerOpen = useCallback(() => {
//             if (isAnimating) return
//             setIsAnimating(true)
//             setIsOpen(true)
//             handleChanges?.(true, 0)
//             setTimeout(() => setIsAnimating(false), 300)
//         }, [isAnimating, handleChanges])

//         const triggerClose = useCallback(() => {
//             if (isAnimating) return
//             setIsAnimating(true)
//             setIsOpen(false)
//             handleChanges?.(false, -1)
//             setTimeout(() => setIsAnimating(false), 300)
//         }, [isAnimating, handleChanges])

//         useImperativeHandle(ref, () => ({
//             open: triggerOpen,
//             close: triggerClose,
//         }))

//         const handleClose = useCallback(() => {
//             if (!clickisable) return
//             triggerClose()
//         }, [clickisable, triggerClose])

//         const bottomPadding =
//             insets.bottom > 0 ? insets.bottom + 20 + keyboardHeight : 20 + keyboardHeight

//         return (
//             <Actionsheet
//                 isOpen={isOpen}
//                 onClose={handleClose}
//                 closeOnOverlayClick={clickisable}
//                 // Snap-point sizing: use the largest snapPoint to approximate height
//                 // Actionsheet doesn't natively support snap points
//             >
//                 {/* Backdrop */}
//                 <ActionsheetBackdrop
//                     onPress={handleClose}
//                     style={{
//                         backgroundColor: isDark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(0, 0, 0, 0.3)',
//                     }}
//                 />

//                 {/* Sheet content */}
//                 <ActionsheetContent
//                     style={{
//                         backgroundColor: isDark ? '#141415' : '#ffffff',
//                         borderTopLeftRadius: 25,
//                         borderTopRightRadius: 25,
//                         // Approximate the largest snapPoint as a maxHeight
//                         maxHeight: resolveMaxHeight(snapPoints),
//                     }}
//                 >
//                     {/* Drag indicator */}
//                     <ActionsheetDragIndicatorWrapper>
//                         <ActionsheetDragIndicator
//                             style={{
//                                 backgroundColor: isDark ? 'rgba(255, 255, 255, 0.3)' : '#D9D9D9',
//                             }}
//                         />
//                     </ActionsheetDragIndicatorWrapper>

//                     {/* Body */}
//                     {scrollEnabled ? (
//                         <ActionsheetScrollView
//                             contentContainerStyle={{ paddingBottom: bottomPadding }}
//                             scrollEnabled={scrollEnabled}
//                         >
//                             {children}
//                         </ActionsheetScrollView>
//                     ) : (
//                         <View style={{ paddingBottom: bottomPadding }}>{children}</View>
//                     )}
//                 </ActionsheetContent>
//             </Actionsheet>
//         )
//     },
// )

// /**
//  * Actionsheet doesn't support snap points natively.
//  * We approximate by taking the largest snap point as maxHeight.
//  * Percentage strings like '80%' → '80%', numbers used directly.
//  */
// function resolveMaxHeight(snapPoints) {
//     if (!snapPoints?.length) return '60%'
//     const last = snapPoints[snapPoints.length - 1]
//     if (typeof last === 'string') return last // e.g. '80%'
//     if (typeof last === 'number') return last // e.g. 400
//     return '60%'
// }

// export default BottomCard
