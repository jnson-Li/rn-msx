import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { AlertContext } from '@/layout/AlertContext'
import { Image } from 'expo-image'
import Animated, {
    useSharedValue,
    useAnimatedReaction,
    useAnimatedScrollHandler,
    useAnimatedRef,
    scrollTo,
    runOnJS,
    useDerivedValue,
} from 'react-native-reanimated'
import Icon from '@/components/Icon'
import { getStockhomeRankingStat, stockMyAcctPos } from '@/api/us-trade'
import { setShowBalance, setIsLoggedIn } from '@/store/slices/userslices'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { HStack, VStack } from '@/components/ui'
import { CartesianChart, Line, useChartPressState, useAreaPath } from 'victory-native'
import AlignAndroidText from '@/components/AlignAndroidText'
import { Button, ButtonText } from '@/components/ui/button'
import homeAD1 from '@/assets/images/homeImgs/homeAD1.png'
import PagerView from 'react-native-pager-view'
import { useIsFocused } from '@react-navigation/native'
import { jsTheme } from '@/theme/jstheme'

const HomeSwiper = ({ route, navigation }) => {
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const timerAccectRef = useRef(null) // 定时器引用
    const pagerRef = useRef(null)

    const [loading, setLoading] = useState(false)
    const { theme, showBalance, isLoggedIn } = useSelector((state) => state.user)

    // ---- 新增 autoplay 管理相关 refs / state ----
    const PAGE_COUNT = 3 // 视你的 PagerView 中页数而定（这里是 3 个 HStack），若动态生成请相应改为 React.Children.count(...)
    const AUTOPLAY_MS = 4000 // 自动翻页间隔
    const PAUSE_AFTER_INTERACTION_MS = 5000 // 用户交互后延迟恢复 autoplay

    const pagerTimerRef = useRef(null) // interval id for autoplay
    const resumeTimerRef = useRef(null) // timeout id that restarts autoplay after interaction
    const currentIndexRef = useRef(0) // 保存当前索引，避免闭包问题
    const [pageIndex, setPageIndex] = useState(0) // 可选：用于在界面上显示当前页或其他逻辑

    const goToNextPage = useCallback(() => {
        const next = (currentIndexRef.current + 1) % PAGE_COUNT
        // set native pager
        if (pagerRef.current && typeof pagerRef.current.setPage === 'function') {
            try {
                pagerRef.current.setPage(next)
            } catch (e) {
                // 有时 ref 的类型差异，可兼容调用
                if (pagerRef.current && pagerRef.current.setPageWithoutAnimation) {
                    pagerRef.current.setPageWithoutAnimation(next)
                }
            }
        }
        currentIndexRef.current = next
        runOnJS(setPageIndex)(next)
    }, [])

    const startAutoPlay = useCallback(() => {
        // 防止重复创建
        if (pagerTimerRef.current) return
        pagerTimerRef.current = setInterval(() => {
            goToNextPage()
        }, AUTOPLAY_MS)
    }, [goToNextPage])

    const stopAutoPlay = useCallback(() => {
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
        }
    }, [])

    const pauseAndResumeLater = useCallback(() => {
        // 用于用户交互后暂停 autoplay，并在 PAUSE_AFTER_INTERACTION_MS 后恢复
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
        }
        resumeTimerRef.current = setTimeout(() => {
            startAutoPlay()
            resumeTimerRef.current = null
        }, PAUSE_AFTER_INTERACTION_MS)
    }, [startAutoPlay])

    // 当页面聚焦/失焦时启动或停止 autoplay
    useEffect(() => {
        if (isFocused) {
            startAutoPlay()
        } else {
            stopAutoPlay()
        }
        return () => {
            // Cleanup when effect re-runs
            stopAutoPlay()
        }
    }, [isFocused, startAutoPlay, stopAutoPlay])

    // 在组件卸载时清理定时器
    useEffect(() => {
        return () => {
            stopAutoPlay()
        }
    }, [stopAutoPlay])

    // onPageSelected event: 更新当前索引，并短暂停 autoplay
    const onPageSelected = (e) => {
        const idx = e.nativeEvent.position
        currentIndexRef.current = idx
        setPageIndex(idx)
        // 用户手动切换时暂停并稍后恢复
        pauseAndResumeLater()
    }

    // 触摸开始时也暂停 autoplay，触摸结束后延迟恢复（提高交互体验）
    const onPageTouchStart = () => {
        // 直接暂停
        if (pagerTimerRef.current) {
            clearInterval(pagerTimerRef.current)
            pagerTimerRef.current = null
        }
        // 也清除 resume timer，避免重复
        if (resumeTimerRef.current) {
            clearTimeout(resumeTimerRef.current)
            resumeTimerRef.current = null
        }
    }
    const onPageTouchEnd = () => {
        // 触摸结束后延迟恢复
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
        resumeTimerRef.current = setTimeout(() => {
            startAutoPlay()
            resumeTimerRef.current = null
        }, PAUSE_AFTER_INTERACTION_MS)
    }

    return (
        <PagerView
            ref={pagerRef}
            style={{
                width: '100%',
                height: 120,
            }}
            initialPage={0}
            onPageSelected={onPageSelected}
            onTouchStart={onPageTouchStart}
            onTouchEnd={onPageTouchEnd}
        >
            <HStack className="w-full px-4 border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50] rounded-2xl ">
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-semibold text-[14px]">
                        MSX has fully upgraded its domain to msx.com →
                    </Text>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        Less typing, more trading and profit
                    </Text>
                </VStack>
                <VStack>
                    <Image
                        source={homeAD1}
                        style={{
                            width: 90,
                            height: 88,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-[12px]"
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                        }}
                    >
                        1<Text className="text-[--color-text-subtle-weak]">/3</Text>
                    </Text>
                </VStack>
            </HStack>
            <HStack className="w-full px-4 border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50] rounded-2xl ">
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-semibold text-[14px]">
                        MSX has fully upgraded its domain to msx.com →
                    </Text>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        Less typing, more trading and profit
                    </Text>
                </VStack>
                <VStack>
                    <Image
                        source={homeAD1}
                        style={{
                            width: 90,
                            height: 88,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-[12px]"
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                        }}
                    >
                        2<Text className="text-[--color-text-subtle-weak]">/3</Text>
                    </Text>
                </VStack>
            </HStack>
            <HStack className="w-full px-4 border justify-center items-center border-[--color-border-line] bg-[--color-background-primary50] rounded-2xl ">
                <VStack className="flex-1 gap-2">
                    <Text className="text-[--color-text] font-semibold text-[14px]">
                        MSX has fully upgraded its domain to msx.com →
                    </Text>
                    <Text className="text-[--color-text-weak] text-[12px]">
                        Less typing, more trading and profit
                    </Text>
                </VStack>
                <VStack>
                    <Image
                        source={homeAD1}
                        style={{
                            width: 90,
                            height: 88,
                        }}
                        contentFit="contain"
                    />
                    <Text
                        className="text-[--color-text] text-[12px]"
                        style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                        }}
                    >
                        3<Text className="text-[--color-text-subtle-weak]">/3</Text>
                    </Text>
                </VStack>
            </HStack>
        </PagerView>
    )
}
export default HomeSwiper
