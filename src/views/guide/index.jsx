import React, { useEffect, useState, useRef } from 'react'
import { StyleSheet, View, Text, Image, TouchableOpacity, Animated } from 'react-native'
import { useSelector, useDispatch } from 'react-redux'
import { setTheme } from '@/store/slices/userslices'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import PagerView from 'react-native-pager-view'
import { setFirstLaunch } from '@/store/slices/userslices'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'

export default function Guide() {
    const { theme } = useSelector((state) => state.user)
    const [currentPage, setCurrentPage] = useState(0)
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const { t } = useTranslation()
    const pagerRef = useRef(null)
    const totalPages = 4
    // 展示页面
    const [prevViewPage, setPrevPage] = useState(0)
    // 动画值
    const scrollX = useRef(new Animated.Value(0)).current

    // useEffect(() => {
    //   dispatch(setTheme('dark'))

    //   return () => {
    //     dispatch(setTheme(theme))
    //   }

    // }, [])

    const handleSkip = () => {
        dispatch(setFirstLaunch(false))
        // setPrevPage(1)
    }

    const onPageScroll = (e) => {
        const { position, offset } = e.nativeEvent
        scrollX.setValue(position + offset)
    }

    const onPageSelected = (e) => {
        setCurrentPage(e.nativeEvent.position)
    }

    const handleDotPress = (index) => {
        pagerRef.current?.setPage(index)
    }

    if (prevViewPage == 0) {
        return (
            <View className="flex-1 bg-[--bg-color]">
                <PagerView
                    ref={pagerRef}
                    style={{ paddingTop: insets.top, flex: 8 }}
                    onPageScroll={onPageScroll}
                    onPageSelected={onPageSelected}
                    initialPage={currentPage}
                >
                    <View key="1" className="flex-1 px-5">
                        <View className="items-center" style={{ paddingVertical: 60 }}>
                            <Image
                                source={require('@/assets/images/guide/guide_1.png')}
                                className="w-90 h-90"
                                resizeMode="contain"
                            />
                        </View>
                        <View style={{ paddingBottom: 60 }}>
                            <Text className="text-[--color-text] text-[24px] font-[600] ">
                                {t('guide_page1_title')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                                {t('guide_page1_subtitle1')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                                {t('guide_page1_subtitle2')}
                            </Text>
                        </View>
                    </View>

                    <View key="2" className="flex-1 px-5">
                        <View className="items-center" style={{ paddingVertical: 60 }}>
                            <Image
                                source={require('@/assets/images/guide/guide_2.png')}
                                className="w-90 h-90"
                                resizeMode="contain"
                            />
                        </View>
                        <View style={{ paddingBottom: 88 }}>
                            <Text className="text-[--color-text] text-[24px] font-[600]">
                                {t('guide_page2_title')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                                {t('guide_page2_subtitle1')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                                {t('guide_page2_subtitle2')}
                            </Text>
                        </View>
                    </View>

                    <View key="3" className="flex-1 px-5">
                        <View className="items-center" style={{ paddingVertical: 60 }}>
                            <Image
                                source={require('@/assets/images/guide/guide_3.png')}
                                className="w-90 h-90"
                                resizeMode="contain"
                            />
                        </View>
                        <View style={{ paddingBottom: 88 }}>
                            <Text className="text-[--color-text] text-[24px] font-[600] ">
                                {t('guide_page3_title')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                                {t('guide_page3_subtitle1')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                                {t('guide_page3_subtitle2')}
                            </Text>
                        </View>
                    </View>
                    <View key="4" className="flex-1 px-5">
                        <View className="items-center" style={{ paddingVertical: 60 }}>
                            <Image
                                source={require('@/assets/images/guide/guide_4.png')}
                                className="w-90 h-90"
                                resizeMode="contain"
                            />
                        </View>
                        <View>
                            <Text className="text-[--color-text] text-[24px] font-[600]">
                                {t('guide_page4_title')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                                {t('guide_page4_subtitle1')}
                            </Text>
                            <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                                {t('guide_page4_subtitle2')}
                            </Text>
                        </View>
                        <View className="items-center" style={{ paddingTop: 90 }}>
                            <Button
                                className={`w-full h-14 mt-10 rounded-lg bg-[--btn-bg-color] px-4  items-center justify-center`}
                                onPress={() => {
                                    handleSkip()
                                }}
                            >
                                <ButtonText className={`text-[--color-text-high]`}>
                                    {t('guide_return')}
                                </ButtonText>
                            </Button>
                        </View>
                    </View>
                </PagerView>

                {currentPage !== 3 && (
                    <View
                        className="flex-row items-center justify-between px-5"
                        style={{ paddingBottom: insets.bottom, flex: 3 }}
                    >
                        {/* 指示器 */}
                        <View className="flex-row items-center">
                            {[...Array(totalPages)].map((_, index) => {
                                const inputRange = [index - 1, index, index + 1]

                                // 宽度动画：当前页变长，其他页短
                                const width = scrollX.interpolate({
                                    inputRange,
                                    outputRange: [8, 16, 8],
                                    extrapolate: 'clamp',
                                })

                                // 透明度动画：当前页完全不透明，其他页半透明
                                const opacity = scrollX.interpolate({
                                    inputRange,
                                    outputRange: [0.3, 1, 0.3],
                                    extrapolate: 'clamp',
                                })

                                return (
                                    <TouchableOpacity
                                        key={index}
                                        onPress={() => handleDotPress(index)}
                                        activeOpacity={0.8}
                                        hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
                                    >
                                        <Animated.View
                                            className="bg-[--color-text]"
                                            style={{
                                                width,
                                                opacity,
                                                height: 8,
                                                borderRadius: 4,
                                                marginRight: index < totalPages - 1 ? 8 : 0,
                                            }}
                                        />
                                    </TouchableOpacity>
                                )
                            })}
                        </View>

                        <TouchableOpacity
                            onPress={handleSkip}
                            hitSlop={10}
                            className="border border-[--color-text-weak] rounded-[6px]"
                            style={{ paddingHorizontal: 8, paddingVertical: 4 }}
                        >
                            <Text className="text-[--color-text-weak] text-[14px] font-[400]">
                                {t('skip')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        )
    }
    if (prevViewPage == 1) {
        return (
            <View className="flex-1">
                <View className="flex-1 px-5">
                    <View className="items-center" style={{ paddingVertical: 90 }}>
                        <Image
                            source={require('@/assets/images/guide/guide_4.png')}
                            className="w-60 h-60"
                            resizeMode="contain"
                        />
                    </View>
                    <View>
                        <Text className="text-[#fff] text-[24px] font-[600] leading-[17px]">
                            丰富的交易品类
                        </Text>
                        <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                            超过200种主流美股现货资产
                        </Text>
                        <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                            热门美股代币永续合约产品
                        </Text>
                    </View>
                    <View className="items-center" style={{ paddingTop: 70 }}>
                        <Button
                            title="下一步"
                            type="black"
                            isRounded
                            fontColor="#fff"
                            onPress={() => {
                                setPrevPage(2)
                            }}
                        ></Button>
                    </View>
                </View>
            </View>
        )
    }
    if (prevViewPage == 2) {
        return (
            <View className="flex-1">
                <View className="flex-1 px-5">
                    <View className="items-center" style={{ paddingVertical: 90 }}>
                        <Image
                            source={require('@/assets/images/guide/guide_2.png')}
                            className="w-60 h-60"
                            resizeMode="contain"
                        />
                    </View>
                    <View style={{ paddingBottom: 88 }}>
                        <Text className="text-[#fff] text-[24px] font-[600] leading-[17px]">
                            456545698
                        </Text>
                        <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px] mt-[16px]">
                            超过200种主流美股现货资产
                        </Text>
                        <Text className="text-[--color-text-weak] text-[14px] font-[400] leading-[20px]">
                            热门美股代币永续合约产品
                        </Text>
                    </View>
                </View>
            </View>
        )
    }
}
