import React from 'react'
import { View, Text, TouchableOpacity, FlatList, RefreshControl, Platform } from 'react-native'
import { useState, useCallback, useEffect, useRef } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import Separator from '@/components/Separator'
import { useNavigation } from '@react-navigation/core'
import { queryUsStocksList, stockMyAcctPos } from '@/api/us-trade'
import AlignAndroidText from '@/components/AlignAndroidText'

import useSortType from '@/hooks/useSortType'
import SortIcon from '@/assets/icon/SortIcon'
import Icon from '@/components/Icon'
// import {
//     Actionsheet,
//     ActionsheetContent,
//     ActionsheetItem,
//     ActionsheetItemText,
//     ActionsheetDragIndicator,
//     ActionsheetDragIndicatorWrapper,
//     ActionsheetBackdrop,
// } from '@/components/ui/actionsheet'
// import ShareModal from './ShareModal'
import { emitter } from '@/utils/bus.js'

const CurrentHoldings = ({ route }) => {
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    // const [shareModuleShow, setShareModuleShow] = useState(false)
    const [loading, setLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()
    const [shareInfo, setShareInfo] = useState({})
    const { myAcctPosList } = useSelector((state) => state.deal)
    const [dataList, setDataList] = useState(myAcctPosList)
    const [orderType, setOrderType] = useState('')
    const countRef = useRef(0)

    const [orderList, setOrderList] = useState([0, 0, 0, 0])
    // const shareModuleClose = useCallback(() => {
    //     setShareModuleShow(false)
    // }, [])
    // const shareModuleOpen = useCallback(() => {
    //     setShareModuleShow(true)
    // }, [])

    const getSortType = () => {
        console.log('getSortType >', countRef.current, orderType)
        let sorted = [...myAcctPosList]
        switch (countRef.current) {
            case 1:
                sorted.sort(
                    (a, b) =>
                        parseFloat(orderType == 'balance' ? b.balance : b.pnlRatio) -
                        parseFloat(orderType == 'balance' ? a.balance : a.pnlRatio),
                )
                break
            case 2:
                sorted.sort(
                    (a, b) =>
                        parseFloat(orderType == 'balance' ? a.balance : a.pnlRatio) -
                        parseFloat(orderType == 'balance' ? b.balance : b.pnlRatio),
                )
                break
            case 'default':
                sorted = myAcctPosList
                break
        }
        setDataList(sorted)
    }

    const orderBtn = (key) => {
        console.log('[ orderBtn ] >', key)
        if (key != orderType) {
            countRef.current = 1
        } else {
            countRef.current++
        }
        setOrderType(key)
        if (countRef.current > 2) {
            countRef.current = 0
        }
        switch (key) {
            case 'balance':
                setOrderList([countRef.current, 0])
                break
            case 'pAndl':
                setOrderList([0, countRef.current])
                break

            default:
                setOrderList([0, 0])
                break
        }
    }

    const getStockMyAcctPos = async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        // console.log('[ 我的持仓详情aaaaa >', res.data)
        if (res.extra.code == 0) {
            if (res.data.items == null) {
                dispatch(setMyAcctPosList([]))
            } else {
                dispatch(setMyAcctPosList(res.data.items))
            }
        }
    }

    useEffect(() => {
        if (myAcctPosList.length !== 0) {
            getSortType()
        }
    }, [myAcctPosList, orderType, countRef.current])

    useEffect(() => {
        if (myAcctPosList.length == 0) {
            getStockMyAcctPos()
        }
        emitter.on('DEALS_DONE', getStockMyAcctPos)
        return () => emitter.off('DEALS_DONE', getStockMyAcctPos)
    }, [])
    return (
        <View className="flex-1 px-4">
            <HStack className="items-center justify-between mt-4">
                <AlignAndroidText
                    className="text-[12px] text-[--color-text-weak]"
                    style={{
                        width: '20%',
                    }}
                >
                    {t('commonall_enterfield_title_token')}/{t('commonall_filter_title_price')}
                </AlignAndroidText>
                <TouchableOpacity
                    onPress={() => {
                        orderBtn('balance')
                    }}
                >
                    <HStack className="items-center">
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={{
                                fontSize: 12,
                                marginTop: Platform.OS == 'android' ? -1 : 0,
                            }}
                        >
                            {t('commonall_enterfield_title_balance')}
                        </AlignAndroidText>
                        <SortIcon themeType={orderList[0]} />
                    </HStack>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => {
                        orderBtn('pAndl')
                    }}
                >
                    <HStack className="items-center">
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={{
                                fontSize: 12,
                                marginTop: Platform.OS == 'android' ? -1 : 0,
                            }}
                        >
                            {t('stonks_unrealized_profit_loss')}
                        </AlignAndroidText>
                        <SortIcon themeType={orderList[1]} />
                    </HStack>
                </TouchableOpacity>

                <AlignAndroidText
                    className="text-[--color-text-weak] text-[12px] text-center"
                    style={{
                        width: '20%',
                    }}
                >
                    {t('stonks_cost_price')}
                </AlignAndroidText>
                <AlignAndroidText
                    className="text-[--color-text-weak] text-[12px] text-center"
                    style={{
                        width: '20%',
                    }}
                >
                    {t('swaptrade_share_header_share')}
                </AlignAndroidText>
            </HStack>
            <FlatList
                data={dataList}
                renderItem={({ item, index }) => (
                    <HStack key={index} className="items-center justify-between mt-3">
                        <VStack className="items-start w-1/5 h-14 justify-evenly ">
                            <Text className="font-[500] text-[--color-text]">
                                {item?.symbol === 'USDT' ? item?.symbol : item?.symbol + '.M'}
                            </Text>
                            <Text className="font-[500] text-[--color-text-subtle] text-[12px]">
                                {'$' + item?.price}
                            </Text>
                        </VStack>
                        <VStack className="w-1/5 h-14 justify-evenly">
                            <Text className="font-[500] text-[--color-text]">{item?.balance}</Text>
                            <Text className="font-[500] text-[--color-text-subtle] text-[12px]">
                                {'$' + item.amtTotal}
                            </Text>
                        </VStack>
                        <VStack className="items-center w-1/5 h-14 justify-evenly">
                            <Text
                                className={`font-[500]  text-left ${
                                    Number(item?.pnlRatio) > 0
                                        ? 'text-[--color-text-up]'
                                        : Number(item?.pnlRatio) < 0
                                          ? 'text-[--color-text-down]'
                                          : 'text-[--color-text-weak]'
                                }`}
                            >
                                {Number(item?.pnlRatio) > 0
                                    ? '+' + Number(item?.pnlRatio) + '%'
                                    : Number(item?.pnlRatio) + '%'}
                            </Text>
                            <Text
                                className={`font-[500]  text-left text-[12px] ${
                                    Number(item?.pnlAmt) > 0
                                        ? 'text-[--color-text-up]'
                                        : Number(item?.pnlAmt) < 0
                                          ? 'text-[--color-text-down]'
                                          : 'text-[--color-text-weak]'
                                }`}
                            >
                                {Number(item?.pnlAmt) > 0
                                    ? '+$' + Number(item?.pnlAmt).toFixed(2)
                                    : Number(item?.pnlAmt) < 0
                                      ? '-$' + Math.abs(Number(item?.pnlAmt)).toFixed(2)
                                      : '$' + Number(item?.pnlAmt).toFixed(2)}
                            </Text>
                        </VStack>

                        <VStack className="items-center justify-center w-1/5 h-14">
                            <Text className="font-[500] text-[--color-text-weak]">
                                ${item?.costPrice}
                            </Text>
                        </VStack>

                        <TouchableOpacity
                            className="items-center justify-center w-1/5 h-14"
                            onPress={() => {
                                setShareInfo(item)
                                navigation.navigate('ShareModal', item)
                            }}
                        >
                            <Icon size={20} className=" text-[--color-text-weak]" icon="&#xe606;" />
                        </TouchableOpacity>
                    </HStack>
                )}
                ListEmptyComponent={
                    <View className="flex-col items-center justify-center">
                        <Image
                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                            style={{
                                width: 150,
                                height: 150,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[16px] font-medium text-center text-[--color-text]">
                            {t('colisting_list_text_nodata')}
                        </Text>
                    </View>
                }
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={loading}
                        onRefresh={() => {
                            getStockMyAcctPos()
                        }}
                    />
                }
            />
            {/* <Actionsheet
                isOpen={shareModuleShow}
                snapPoints={[100]}
                onClose={() => shareModuleClose()}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full px-4">
                            <Text className="text-[16px] font-[500]">
                                {t('swaptrade_share_header_share')}
                            </Text>

                            <TouchableOpacity onPress={() => shareModuleClose()}>
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />
                        <ShareModal shareInfo={shareInfo} close={shareModuleClose} />
                    </View>
                </ActionsheetContent>
            </Actionsheet> */}
        </View>
    )
}

export default CurrentHoldings

const Balance = ({ setType, setOrder }) => {
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const { t, i18n } = useTranslation()
    return (
        <TouchableOpacity
            onPress={() => {
                changeStyleStatusBar()
                setType('balance')
                setOrder(styleStatusBar)
            }}
            className="flex-row items-center justify-center gap-1"
            style={{
                width: '20%',
                height: '100%',
            }}
        >
            <AlignAndroidText className="text-[--color-text-weak] text-[12px]">
                {t('commonall_enterfield_title_balance')}
            </AlignAndroidText>
            <View>
                <SortIcon themeType={styleStatusBar} />
            </View>
        </TouchableOpacity>
    )
}
const PnlRatio = ({ setType, setOrder }) => {
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const { t, i18n } = useTranslation()

    return (
        <TouchableOpacity
            onPress={() => {
                changeStyleStatusBar()
                setType('pnlRatio')
                setOrder(styleStatusBar)
            }}
            className="flex-row items-center justify-center gap-1"
            style={{
                width: '20%',
                height: '100%',
            }}
        >
            <AlignAndroidText className="text-[--color-text-weak] text-[12px] ">
                {t('stonks_unrealized_profit_loss')}
            </AlignAndroidText>
            <View>
                <SortIcon themeType={styleStatusBar} />
            </View>
        </TouchableOpacity>
    )
}
