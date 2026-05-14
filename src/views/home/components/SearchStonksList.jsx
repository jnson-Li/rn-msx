import React from 'react'
import { View, Pressable, FlatList, StyleSheet } from 'react-native'
import { Image } from 'expo-image'
import { useEffect, useState, useMemo, useRef, useCallback } from 'react'
import { VStack } from '@/components/ui'
import { Input, InputField } from '@/components/ui'
import AppText from '@/components/AppText'
import Icon from '@/components/Icon'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/utils/utils.js'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { queryUsStocksList } from '@/api/us-trade'
import { debounce } from 'lodash-es'
import Blurred3DBadge from '@/components/Blurred3DImage'
import { setStonk100ListStore } from '@/store/slices/dealslices'
import { StackActions } from '@react-navigation/native'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import { useAppFontStyle } from '@/components/AppText'

const ITEM_HEIGHT = 80
const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)
const styles = StyleSheet.create({
    symbolText: {
        fontSize: scaleUpFont(17),
        lineHeight: scaleUpFont(20),
    },
    contractTag: {
        marginLeft: scaleUp(5),
        paddingHorizontal: scaleUp(5),
        borderRadius: scaleUp(5),
    },
    contractTagText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(17),
    },
    iconWrapper: {
        width: scaleUp(38),
        height: scaleUp(38),
        marginRight: scaleUp(8),
        borderRadius: scaleUp(999),
        overflow: 'visible',
    },
})

const SearchStonksList = ({
    navigation,
    close,
    detailsRouteName = 'Stonks100DetailsV2',
    useReplace = false,
    onItemPress,
}) => {
    const { t, i18n } = useTranslation()
    const dispatch = useDispatch()
    const [searchText, setSearchText] = useState('')
    const { stonkList } = useSelector((state) => state.deal)
    const [refreshing, setRefreshing] = useState(false)
    const [data, setData] = useState(stonkList)
    const theme = useSelector((state) => state.user.theme)
    const [isFocus, setIsFocus] = useState(false)
    const isFirstRun = useRef(true)
    const inputFontStyle = useAppFontStyle({
        fontFamily: 'regular',
        useFontForAllLanguages: true,
    })
    const fetchResults = useCallback(
        (keyword = '', shouldRefresh = true) => {
            if (shouldRefresh) {
                setRefreshing(true)
            }

            queryUsStocksList({
                page: 1,
                pageSize: 260,
                search: keyword,
            })
                .then((res) => {
                    const items = res?.data?.data ?? []

                    if (!keyword) {
                        dispatch(setStonk100ListStore(items))
                    }

                    setData(items)
                })
                .catch((err) => {
                    console.error('SearchStonksList request failed:', err)
                })
                .finally(() => {
                    setRefreshing(false)
                })
        },
        [dispatch],
    )

    const debouncedSearch = useMemo(
        () =>
            debounce((text) => {
                fetchResults(text)
            }, 1000),
        [fetchResults],
    )

    useEffect(() => {
        if (searchText.trim()) return
        setData(stonkList)
    }, [searchText, stonkList])

    useEffect(() => {
        if (isFirstRun.current) {
            isFirstRun.current = false
            return
        }

        const keyword = searchText.trim()
        if (!keyword) {
            debouncedSearch.cancel()
            setData(stonkList)
            return
        }

        debouncedSearch(keyword)
        return () => {
            debouncedSearch.cancel()
        }
    }, [debouncedSearch, searchText, stonkList])

    return (
        <View className="h-full">
            <Input
                className={`mb-4 rounded-3xl h-12 bg-[--color-background-primary100] ${isFocus ? '' : 'border-0'} `}
                variant="outline"
                size="md"
                isDisabled={false}
                isInvalid={false}
                isReadOnly={false}
                onFocus={() => setIsFocus(true)}
                onBlur={() => setIsFocus(false)}
            >
                <Icon size={20} className="ml-4 text-[--color-text]" icon="&#xe620;" />
                <InputField
                    style={inputFontStyle}
                    className="text-[--color-text-subtle]"
                    placeholderTextColor={
                        theme == 'dark'
                            ? jsTheme.dark.colorTextSubtle
                            : jsTheme.light.colorTextSubtle
                    }
                    placeholder={t('stonks_search_name_or_code')}
                    value={searchText}
                    onChangeText={(text) => setSearchText(text)}
                />
            </Input>

            <FlatList
                data={data}
                renderItem={({ item }) => (
                    <Pressable
                        className="flex flex-row items-center justify-between"
                        style={{ height: ITEM_HEIGHT }}
                        onPress={() => {
                            close()
                            if (onItemPress) {
                                onItemPress(item)
                                return
                            }
                            if (useReplace) {
                                navigation.dispatch(
                                    StackActions.replace(detailsRouteName, item),
                                )
                            } else {
                                navigation.navigate(detailsRouteName, item)
                            }
                        }}
                    >
                        <View className="flex-row items-center w-1/2 gap-3">
                            <View
                                className="items-center justify-center bg-[--color-background-primary100]"
                                style={styles.iconWrapper}
                            >
                                <Blurred3DBadge
                                    src={item.icon}
                                    symbol={item.symbol}
                                    product={item.product}
                                    containerSize={scaleUp(30)}
                                    size={scaleUp(22)}
                                />
                            </View>
                            <View className="flex flex-row items-center justify-center">
                                <AppText
                                    style={styles.symbolText}
                                    className="font-medium text-[--color-text]"
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    {item.symbol}.M
                                </AppText>
                                <AppText
                                    style={styles.contractTagText}
                                    className="text-center font-[500] ml-1 text-[--color-text-subtle]"
                                    fontFamily="medium"
                                    useFontForAllLanguages
                                >
                                    / USDT
                                </AppText>
                            </View>
                        </View>
                        <VStack className="items-end justify-center gap-2 ">
                            <AppText
                                className="text-[14px] font-medium  text-[--color-text]"
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {'$' + item.price}
                            </AppText>
                            <AppText
                                className={`font-medium  ${
                                    item.todaysChange < 0
                                        ? 'text-[--color-text-down] text-[12px]'
                                        : 'text-[--color-text-up] text-[12px]'
                                }`}
                                fontFamily="medium"
                                useFontForAllLanguages
                            >
                                {`${
                                    item.todaysChange < 0
                                        ? '-$' + formatNumber(Math.abs(item.todaysChange))
                                        : '+$' + formatNumber(item.todaysChange)
                                } (${formatNumber(item.todaysChangePerc, 2) + '%'})`}
                            </AppText>
                        </VStack>
                    </Pressable>
                )}
                ListFooterComponent={
                    <View className="items-center justify-center w-full h-24">
                        {data.length > 0 && (
                            <AppText className="text-[--color-text-subtle]" fontFamily="regular">
                                {t('no_more_data')}
                            </AppText>
                        )}
                    </View>
                }
                ListEmptyComponent={
                    <View className="flex-col items-center justify-center flex-1">
                        <Image
                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                            style={{
                                width: 150,
                                height: 150,
                            }}
                            contentFit="contain"
                        />
                        <AppText
                            className="text-[16px] font-medium text-center text-[--color-text]"
                            fontFamily="medium"
                        >
                            {t('colisting_list_text_nodata')}
                        </AppText>
                    </View>
                }
                keyExtractor={(item) => item?.symbol}
                showsVerticalScrollIndicator={false}
                initialNumToRender={15}
                refreshing={refreshing}
                onRefresh={() => {
                    fetchResults(searchText.trim())
                }}
                onEndReachedThreshold={0.1}
                getItemLayout={(listData, index) => ({
                    length: ITEM_HEIGHT,
                    offset: ITEM_HEIGHT * index,
                    index,
                })}
            />
            <View className="w-full h-1/6"></View>
        </View>
    )
}

export default SearchStonksList
