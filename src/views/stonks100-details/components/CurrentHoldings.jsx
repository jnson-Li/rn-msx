import React from 'react'
import { View, Text, TouchableOpacity, FlatList } from 'react-native'
import { useState, useCallback, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { AlertContext } from '@/layout/AlertContext'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { setStonkTransactionChangeStore } from '@/store/slices/homeslices'
import Separator from '@/components/Separator'
import { useNavigation } from '@react-navigation/core'

import useSortType from '@/hooks/useSortType'
import SortIcon from '@/assets/icon/SortIcon'
import Icon from '@/components/Icon'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetItem,
    ActionsheetItemText,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import ShareModal from './ShareModal'

const CurrentHoldings = ({ route }) => {
    const { t, i18n } = useTranslation()
    const { showAlert } = useContext(AlertContext)
    const navigation = useNavigation()

    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [shareModuleShow, setShareModuleShow] = useState(false)
    const [loading, setLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()
    const [shareInfo, setShareInfo] = useState({})

    const { stonkTransactionChanges, myAcctPosList } = useSelector((state) => state.home)
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    const shareModuleClose = useCallback(() => {
        setShareModuleShow(false)
    }, [])
    const shareModuleOpen = useCallback(() => {
        setShareModuleShow(true)
    }, [])

    return (
        <View className="flex-1">
            <HStack className="items-center justify-between mt-4">
                <Text className="text-[14px] text-[--color-text-weak] w-1/5">
                    {t('commonall_enterfield_title_token')}/{t('commonall_filter_title_price')}
                </Text>
                <TouchableOpacity
                    onPress={() => {
                        changeStyleStatusBar()
                    }}
                    className="w-1/5"
                >
                    <HStack className="items-center justify-center gap-1">
                        <Text className="text-[--color-text-weak] text-[14px]">
                            {t('commonall_enterfield_title_balance')}
                        </Text>
                        <SortIcon themeType={styleStatusBar} />
                    </HStack>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => {
                        changeStyleStatusBar()
                    }}
                    style={{
                        width: '20%',
                    }}
                >
                    <HStack className="items-center justify-center gap-1">
                        <Text className="text-[--color-text-weak] text-[14px]">
                            {t('stonks_unrealized_profit_loss')}
                        </Text>
                        <SortIcon themeType={styleStatusBar} />
                    </HStack>
                </TouchableOpacity>
                <Text
                    className="text-[--color-text-weak] text-center"
                    style={{
                        width: '20%',
                    }}
                >
                    {t('stonks_cost_price')}
                </Text>
                <Text className="text-[--color-text-weak] w-1/5 text-center">
                    {t('swaptrade_share_header_share')}
                </Text>
            </HStack>
            <View>
                {myAcctPosList.length > 0 ? (
                    <FlatList
                        data={myAcctPosList}
                        renderItem={({ item, index }) => (
                            <HStack key={index} className="items-center justify-between mt-3">
                                <VStack className="items-start w-1/5 h-14 justify-evenly ">
                                    <Text className="font-[500] text-[--color-text]">
                                        {item?.symbol === 'USDT'
                                            ? item?.symbol
                                            : item?.symbol + '.M'}
                                    </Text>
                                    <Text className="font-[500] text-[--color-text-subtle] text-[12px]">
                                        {'$' + item?.price}
                                    </Text>
                                </VStack>
                                <VStack className="w-1/5 tems-start h-14 justify-evenly">
                                    <Text className="font-[500] text-[--color-text]">
                                        {item?.balance}
                                    </Text>
                                    <Text className="font-[500] text-[--color-text-subtle] text-[12px]">
                                        {'$' + item.amtTotal}
                                    </Text>
                                </VStack>
                                <VStack className="w-1/5 tems-start h-14 justify-evenly">
                                    <Text
                                        className={`font-[500] text-left ${
                                            Number(item?.pnlRatio) > 0
                                                ? 'text-[--color-text-up]'
                                                : Number(item?.pnlRatio) < 0
                                                  ? 'text-[--color-text-down]'
                                                  : ''
                                        }`}
                                    >
                                        {Number(item?.pnlRatio) > 0
                                            ? '+' + Number(item?.pnlRatio) + '%'
                                            : Number(item?.pnlRatio) + '%'}
                                    </Text>
                                    <Text
                                        className={`font-[500] text-left text-[12px] ${
                                            Number(item?.pnlAmt) > 0
                                                ? 'text-[--color-text-up]'
                                                : Number(item?.pnlAmt) < 0
                                                  ? 'text-[--color-text-down]'
                                                  : ''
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
                                    <Icon
                                        size={20}
                                        className=" text-[--color-text-weak]"
                                        icon="&#xe606;"
                                    />
                                </TouchableOpacity>
                            </HStack>
                        )}
                        keyExtractor={(item, index) => index.toString()}
                        showsVerticalScrollIndicator={false}
                        refreshing={loading}
                        onRefresh={() => {
                            getStockLimitOrders()
                        }}
                    />
                ) : (
                    <View className="flex-col items-center justify-center">
                        <Image
                            source={theme == 'light' ? frameLightPic : frameDarkPic}
                            style={{
                                width: 200,
                                height: 200,
                            }}
                            contentFit="contain"
                        />
                        <Text className="text-[16px] font-medium text-center text-[--color-text]">
                            {t('colisting_list_text_nodata')}
                        </Text>
                    </View>
                )}
            </View>
            <Actionsheet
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
            </Actionsheet>
        </View>
    )
}

export default CurrentHoldings
