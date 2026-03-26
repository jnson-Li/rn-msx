import { View, Text, TouchableOpacity, Pressable, ScrollView } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TabView from '@/components/TabView'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import Stonk100Abstract from '@/views/contract/components/Stonk100Abstract'
import Stonk100About from '@/views/contract/components/Stonk100About'
import { useSelector, useDispatch } from 'react-redux'
import { useRef, useState, useEffect, useMemo } from 'react'
import navigation from '@/navigation/navigation'
import { queryContractDetail } from '@/api/contract'
import ContractDialog from '@/views/contract/components/ContractDialog'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import ContractHeader from '@/views/contract/components/ContractHeader'
import { useTradingData } from '@/hooks/useTradingData'
import { setCurrentContract } from '@/store/slices/contractslices'
export default function ContractDetails({ route }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    // const resolution = useSelector((state) => state.contract.resolution || '15m')
    const language = useSelector((state) => state.user.language)
    const bottomCardRef = useRef(null)
    const { t } = useTranslation()
    const [contractSummary, setContractSummary] = useState({})
    const [constractDetail, setConstractDetail] = useState('')
    const isFocused = useIsFocused()
    const dispatch = useDispatch()

    // 注意：socketservice 是全局单例，不要在详情页 useEffect 里手动 disconnect/connect，
    // 否则从合约页跳转过来时，前一个页面的 disconnect 可能会把这里刚建立的连接断掉（竞态）。
    // 这里依赖 useTradingData 内部的 subscribe/unsubscribe 去触发连接与退订。
    useTradingData([])

    useEffect(() => {
        const symbolFromRoute = route?.params?.symbol
        const typeFromRoute = route?.params?.type

        // 从合约页跳详情时携带 symbol/type，用于确保 useTradingData 订阅条件满足（symbol + type + resolution + isFocused）。
        // 如果只依赖 redux 的 currentContract，某些情况下 type 可能缺失，导致详情页不订阅。
        if (symbolFromRoute || typeFromRoute) {
            dispatch(
                setCurrentContract((prev) => ({
                    ...(prev || {}),
                    ...(symbolFromRoute ? { symbol: symbolFromRoute } : {}),
                    ...(typeFromRoute ? { type: typeFromRoute } : {}),
                })),
            )
        }
    }, [dispatch, route?.params?.symbol, route?.params?.type])

    const handleTradePress = () => {
        navigation.goBack()
        // navigation.navigate('TestComponents')
    }

    useEffect(() => {
        queryContractDetail(String(currentContract?.symbol).replace('.M-USD', ''), {
            lang: language,
        }).then((res) => {
            setContractSummary(res.data)
            setConstractDetail(res.data.intro)
        })
    }, [currentContract])

    const tabsConfig = useMemo(
        () => [
            {
                title: t('commonall_resultpage_title_details'),
                component: () => (
                    <Stonk100Details
                        onChangeTradePress={handleTradePress}
                    />
                ),

            }

            // t('stonks_summary'),
            // t('stonks_about')
        ],
        [t],
    )
    return (
        <>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <HStack className="items-center w-full px-4 ">
                    <Pressable className="font-bold" onPress={handleTradePress}>
                        <Text
                            style={{ fontFamily: 'iconfont' }}
                            className="iconfont text-[--color-text] text-[24px]"
                        >
                            &#xe672;
                        </Text>
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <ContractHeader
                            symbol={currentContract?.symbol}
                            onPressOpen={() => {
                                console.log("打印哈哈哈");

                                bottomCardRef.current?.present()
                            }}
                            previewContractAssetsRef={bottomCardRef}
                            isFocused={isFocused}
                            isShow={false}
                            useInternalData={false}
                        />
                    </View>
                </HStack>

                <TabView
                    tabs={tabsConfig}
                    topTabsText="text-[16px]"
                    className="px-4"
                    border="partial"
                    disabledScroll={false}
                >
                    {/* <Stonk100Abstract
                        handleTradePress={handleTradePress}
                        summary={contractSummary || {}}
                    /> */}
                    {/* {constractDetail && (
                        <Stonk100About
                            handleTradePress={handleTradePress}
                            detailinfo={constractDetail}
                        />
                    )} */}
                </TabView>
            </ScrollView>
            <ContractDialog ref={bottomCardRef} />
        </>
    )
}
