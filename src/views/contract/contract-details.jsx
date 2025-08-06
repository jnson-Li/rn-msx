import { View, Text, TouchableOpacity, Pressable, ScrollView } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import Stonk100Abstract from '@/views/contract/components/Stonk100Abstract'
import Stonk100About from '@/views/contract/components/Stonk100About'
import Icon from '@/components/Icon'
import { useSelector } from 'react-redux'
import { useRef, useState, useEffect, use } from 'react'
import navigation from '@/navigation/navigation'
import Tooltip from '@/components/Tooltip'
import { favoriteAdd, favoriteDelete, queryContractDetail } from '@/api/contract'
import ContractDialog from '@/views/contract/components/ContractDialog'
import { useToast } from '@/hooks/useToast'
import { useTranslation } from 'react-i18next'
export default function ContractDetails({ route }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const language = useSelector((state) => state.user.language)
    const bottomCardRef = useRef(null)
    const toast = useToast()
    const { t } = useTranslation()
    const [isCollection, setIsCollection] = useState(false)
    const [contractSummary, setContractSummary] = useState({})
    const [constractDetail, setConstractDetail] = useState('')

    const handleTradePress = () => {
        navigation.goBack()
        // navigation.navigate('TestComponents')
    }

    useEffect(() => {
        setIsCollection(currentContract?.is_favorite == 0 ? false : true)
    }, [currentContract?.is_favorite])

    const handleAddFavoriteOrCancel = () => {
        if (isCollection) {
            favoriteDelete({
                symbol: currentContract?.symbol.replace('.M-USD', ''),
                type: 2,
            }).then((res) => {
                toast.show({
                    message: '取消收藏',
                    type: 'success',
                    duration: 2000,
                    position: 'top',
                    offset: -80,
                })
                setIsCollection(false)
            })
        } else {
            favoriteAdd({
                symbol: currentContract?.symbol.replace('.M-USD', ''),
                type: 2,
            })
                .then((res) => {
                    toast.show({
                        message: '添加收藏地址',
                        type: 'success',
                        duration: 2000,
                        position: 'top',
                        offset: -80,
                    })
                    setIsCollection(true)
                })
                .catch((error) => {
                    console.log('error', error)
                })
        }
    }

    useEffect(() => {
        queryContractDetail(currentContract?.symbol.replace('.M-USD', ''), {
            lang: language,
        }).then((res) => {
            setContractSummary(res.data)
            setConstractDetail(res.data.intro)
        })
    }, [currentContract])
    return (
        <>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <HStack className="items-center w-full px-4 pt-4 pb-4">
                    <Pressable className="pr-2 font-bold" onPress={handleTradePress}>
                        {/* <Icon size={24} color="--color-text" icon="&#xe672;" /> */}
                        <Text
                            style={{ fontFamily: 'iconfont' }}
                            className="iconfont text-[--color-text] text-[24px]"
                        >
                            &#xe672;
                        </Text>
                    </Pressable>
                    <View className="flex-1">
                        <View className="flex-row items-center justify-between ">
                            <Pressable onPress={() => bottomCardRef?.current?.open()}>
                                <View className="flex-row items-center gap-[4px]">
                                    <Text className="text-[20px] font-bold text-[--color-text]">
                                        {currentContract?.symbol}
                                    </Text>
                                    <View className="pb-[2px] pt-[1px] px-[4px] bg-[--color-background-primary100] rounded-[4px]">
                                        <Text className="text-[--color-text-primary] text-center text-[12px] font-[400]">
                                            永续
                                        </Text>
                                    </View>
                                    <Icon size={16} color="--color-text" icon="&#xe638;" />
                                </View>
                            </Pressable>
                            <View className="flex-row items-center gap-[16px]">
                                {isCollection ? (
                                    <TouchableOpacity onPress={() => handleAddFavoriteOrCancel()}>
                                        <Text className="iconfont text-[--color-text-warning] text-[22px]">
                                            &#xe604;
                                        </Text>
                                    </TouchableOpacity>
                                ) : (
                                    <TouchableOpacity onPress={() => handleAddFavoriteOrCancel()}>
                                        <Icon size={22} color="--color-text" icon="&#xe603;" />
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        <View className="flex-row items-center gap-[4px]">
                            <Text className="text-[--color-text] text-[14px]">
                                {'$' + currentContract?.price}
                            </Text>
                            <Text
                                className={`text-[${currentContract?.diffValue > 0 ? '--color-text-up' : '--color-text-down'}] text-[12px]`}
                            >
                                {currentContract?.diffValue > 0
                                    ? '+$' +
                                      Number(Math.abs(currentContract?.diffValue || 0)).toFixed(2)
                                    : '-$' +
                                      Number(Math.abs(currentContract?.diffValue || 0)).toFixed(
                                          2,
                                      )}{' '}
                                {`(${currentContract?.upDownsScope}%)`}
                            </Text>
                        </View>
                    </View>
                </HStack>

                <TopTabs
                    tabs={[
                        t('commonall_resultpage_title_details'),
                        t('stonks_summary'),
                        t('stonks_about'),
                    ]}
                    shouldAnimate={true}
                    topTabsText="text-[16px]"
                    initial={0}
                    className="px-4"
                    border="partial"
                >
                    <Stonk100Details handleTradePress={handleTradePress} />
                    <Stonk100Abstract
                        handleTradePress={handleTradePress}
                        summary={contractSummary || {}}
                    />
                    {constractDetail && (
                        <Stonk100About
                            handleTradePress={handleTradePress}
                            detailinfo={constractDetail}
                        />
                    )}
                </TopTabs>
            </ScrollView>
            <ContractDialog ref={bottomCardRef} />
        </>
    )
}
