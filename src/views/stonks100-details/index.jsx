import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useState, useRef, useEffect, useContext } from 'react'
import { HStack, VStack, Input, InputField } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'

import FavoriteIcon from '@/assets/icon/FavoriteIcon'

import { AlertContext } from '@/layout/AlertContext'
import TabView from '@/components/TabView'
import SkeletonLoading from 'expo-skeleton-loading'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { favoriteAdd, favoriteDelete, favoriteCheck } from '@/api/us-trade.js'
import { setStonkFavoriteChangeStore } from '@/store/slices/homeslices'
import Transaction from '@/views/stonks100-details/components/Transaction'
import { useSelector, useDispatch } from 'react-redux'
import CurrentEntrustment from '@/views/stonks100-details/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details/components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
const Stonks100Details = ({ route }) => {
    const { showAlert } = useContext(AlertContext)
    const detailInfo = route.params
    const { t, i18n } = useTranslation()
    const { stonkFavoriteChange } = useSelector((state) => state.home)
    const dispatch = useDispatch()
    const toast = useToast()

    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [isLoading, setIsLoading] = useState(false)

    const [isFavorite, setIsFavorite] = useState(detailInfo?.is_favorite || false)

    // console.log('[ searchValue ] >', searchValue)
    console.log('[ detailInfo ] >', detailInfo)

    // console.log('[ usSharesInput ] >', usSharesInput)

    const routes = [
        {
            title: t('commonall_enterfield_btn_trade'),
            component: Transaction,
            customProps: { detailInfo },
        },
        {
            title: t('stonks_my_token'),
            component: CurrentHoldings,
        },
        {
            title: t('ok_component_okline_trade_settings_show_order_line'),
            component: CurrentEntrustment,
        },
        {
            title: t('stonks_trade_history_orders'),
            component: OrderHistory,
        },
    ]

    const handleFollow = async () => {
        if (!isAuthenticated) {
            return showAlert(`${t('swaptrade_selecttoken_toast_connect_wallet')}`, {
                type: 'error',
            })
        }
        if (isLoading) return
        setIsLoading(true)
        if (isFavorite && detailInfo.symbol) {
            setIsFavorite(false)

            const params = {
                symbol: detailInfo.symbol,
                type: 1,
            }
            const res = await favoriteDelete(params)
            toast.show({
                message: t('trade_tutorials_tooltips_remove_from_favorites'),
                type: 'success',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        } else {
            setIsFavorite(true)

            const params = {
                symbol: detailInfo.symbol,
                type: 1,
            }
            await favoriteAdd(params)
            toast.show({
                message: t('stonks_add_to_favorites'),
                type: 'success',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
        }
        getFavoriteCheck()
        setIsLoading(false)
    }

    const getFavoriteCheck = async () => {
        let params = {
            symbol: detailInfo.symbol,
            type: 1,
        }

        const res = await favoriteCheck(params)
        if (res.extra.code == 0) {
            setIsFavorite(res.data.is_favorite)
            dispatch(setStonkFavoriteChangeStore(stonkFavoriteChange + 1))
        }
    }

    return (
        <View style={{ flex: 1 }} className="bg-[--bg-color]">
            {/* <DismissKeyboard> */}
            <View className="flex-1 px-4">
                <View className="w-full">
                    <HStack className="items-center justify-between mb-4">
                        <HStack className="items-center justify-between gap-1">
                            <TouchableOpacity
                                onPress={() => handleFollow()}
                                className="flex-row items-center justify-center rounded-[4] p-1 border border-[--color-text-subtle-weak] border-solid"
                            >
                                <FavoriteIcon
                                    borderColor={isFavorite ? '#FEAE2B' : '#afafaf'}
                                    fillColor={isFavorite ? '#FEAE2B' : '#fff'}
                                />
                            </TouchableOpacity>
                            {detailInfo.name && detailInfo.symbol ? (
                                <VStack className="items-start gap-2">
                                    <View className="flex-row items-center">
                                        <Text className="px-2 text-[--color-text-subtle] w-60">
                                            {`${
                                                (i18n.language == 'zh'
                                                    ? detailInfo.name_zh
                                                    : detailInfo.name) + ' - MyStonks'
                                            }`}
                                        </Text>
                                    </View>
                                    <View className="flex-row items-center">
                                        <Text className="text-[20px] font-bold text-[--color-text] px-2">
                                            {`${detailInfo.symbol + '.M'}`}
                                        </Text>
                                    </View>
                                </VStack>
                            ) : (
                                <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                    <VStack className="items-start gap-2">
                                        <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                        <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                    </VStack>
                                </SkeletonLoading>
                            )}
                        </HStack>
                        <VStack className="items-end flex-1 gap-2">
                            {detailInfo.price !== undefined ? (
                                <Text className="text-[--color-text] font-semibold text-[16px]">
                                    {'$' + detailInfo.price}
                                </Text>
                            ) : (
                                <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                    <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                </SkeletonLoading>
                            )}
                            {detailInfo.todaysChange !== undefined &&
                            detailInfo.todaysChangePerc !== undefined ? (
                                <Text
                                    className={`font-[500] text-right ${
                                        detailInfo.todaysChange !== undefined &&
                                        detailInfo.todaysChange < 0
                                            ? 'text-[--color-text-down]'
                                            : 'text-[--color-text-up]'
                                    }`}
                                >
                                    {`${
                                        detailInfo.todaysChange < 0
                                            ? '-$' + formatNumber(Math.abs(detailInfo.todaysChange))
                                            : '$' + formatNumber(detailInfo.todaysChange)
                                    } (${formatNumber(detailInfo.todaysChangePerc, 2) + '%'})`}
                                </Text>
                            ) : (
                                <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                                    <View className="w-16 h-4 bg-[--color-background-primary100] rounded"></View>
                                </SkeletonLoading>
                            )}
                        </VStack>
                    </HStack>
                </View>
                <TabView tabs={routes} />
            </View>
            {/* </DismissKeyboard> */}
        </View>
    )
}

export default Stonks100Details
