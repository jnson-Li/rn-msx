import { useState, useEffect, useContext } from 'react'
import { AlertContext } from '@/layout/AlertContext'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Icon from '@/components/Icon'
import { getStockhomeRankingStat, stockMyAcctPos } from '@/api/us-trade'
import Blurred3DBadge from '@/components/Blurred3DImage'
import AreaRangeChartPage from './AreaRangeChartPage'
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
import RiseIcon from '@/assets/icon/RiseIcon'
import DescendIcon from '@/assets/icon/DescendIcon'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import SkeletonLoading from 'expo-skeleton-loading'

const HotSpotStock = ({ route, navigation }) => {
    const insets = useSafeAreaInsets()
    const { t } = useTranslation()
    const { showAlert } = useContext(AlertContext)
    const [hotSpotStock, setHotSpotStock] = useState([])
    const theme = useSelector((state) => state.user.theme)
    // console.log('[ hotSpotStock ] >', hotSpotStock)
    const [loading, setLoading] = useState(false)

    const getData = async () => {
        setLoading(true)
        try {
            const res = await getStockhomeRankingStat()
            const firstThree = res.data.spot_ranking.slice(0, 3)
            setHotSpotStock(firstThree)
        } catch (error) {
            console.error('HotSpotStock', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        getData()
    }, [])

    return (
        <HStack className="items-center py-4 h-60 ">
            {loading ? (
                <View style={{ flex: 1 }}>
                    <SkeletonLoading
                        background={theme === 'light' ? '#d9d9d9' : '#555555'}
                        highlight={theme === 'light' ? '#ffffff' : '#666666'}
                    >
                        <View className="flex flex-row items-center justify-between py-4 h-52">
                            <View className="flex-row items-center justify-between flex-1">
                                <View className="flex flex-row items-center">
                                    <View className="flex-row gap-2">
                                        <View className="flex-1 h-44 bg-[--color-background-primary100] rounded"></View>
                                        <View className="flex-1 h-44 bg-[--color-background-primary100] rounded"></View>
                                        <View className="flex-1 h-44 bg-[--color-background-primary100] rounded"></View>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </SkeletonLoading>
                </View>
            ) : (
                <HStack className="items-center justify-between w-full gap-4">
                    {hotSpotStock.map((item) => (
                        <VStack
                            key={item.symbol}
                            className="flex-1  py-4 px-2 rounded-lg gap-2 bg-[--color-background-primary50]"
                        >
                            <HStack className="items-center justify-start gap-2">
                                <Blurred3DBadge
                                    containerSize={20}
                                    size={16}
                                    src={item.logo}
                                    symbol={item.symbol}
                                />
                                <Text className="text-[--color-text] text-[14px]">
                                    {item.symbol + '.M'}
                                </Text>
                            </HStack>
                            <Text className="text-[--color-text] text-[14px]">
                                {'$' + item.price}
                            </Text>
                            <HStack className="items-center gap-1">
                                {item.change_perc > 0 ? <RiseIcon /> : <DescendIcon />}
                                <Text
                                    className={`font-medium  ${
                                        item.change_perc < 0
                                            ? 'text-[--color-text-down] text-[12px]'
                                            : 'text-[--color-text-up] text-[12px]'
                                    }`}
                                >
                                    {(item.change_perc < 0 ? '' : '+') +
                                        formatNumber(item.change_perc, 2) +
                                        '%'}
                                </Text>
                            </HStack>
                            <View style={{ width: '100%', height: 60 }}>
                                <AreaRangeChartPage
                                    data={item.day_close_list}
                                    changePerc={item.change_perc}
                                />
                            </View>
                        </VStack>
                    ))}
                </HStack>
            )}
        </HStack>
    )
}
export default HotSpotStock
