import { View, Text, TouchableOpacity, Pressable, ScrollView } from 'react-native'
import { HStack, VStack } from '@/components/ui'
import TopTabs from '@/components/Toptabs'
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
import { updateCurrentContractFields } from '@/store/slices/contractslices'
export default function ContractDetails({ route }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const resolution = useSelector((state) => state.contract.resolution || '15m')
    const language = useSelector((state) => state.user.language)
    const bottomCardRef = useRef(null)
    const { t } = useTranslation()
    const dispatch = useDispatch()
    const [contractSummary, setContractSummary] = useState({})
    const [constractDetail, setConstractDetail] = useState('')
    const isFocused = useIsFocused()
    const { data: symbolData } = useTradingData(
        currentContract?.symbol,
        currentContract.type,
        resolution,
    )

    const [wsData, setData] = useState({})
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

    useEffect(() => {
        const { change, change_prec, close } = symbolData || {}
        // if (change && change_prec && close) {
        //     dispatch(
        //         updateCurrentContractFields({
        //             price: close,
        //             diffValue: change,
        //             upDownsScope: change_prec,
        //         }),
        //     )
        // }
        setData(symbolData)
    }, [symbolData])

    const tabsConfig = useMemo(
        () => [t('commonall_resultpage_title_details'), t('stonks_summary'), t('stonks_about')],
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
                            onPressOpen={() => bottomCardRef.current?.snapToIndex(0)}
                            previewContractAssetsRef={bottomCardRef}
                            isFocused={isFocused}
                            isShow={false}
                            realTimeData={wsData}
                            useInternalData={false}
                        />
                    </View>
                </HStack>

                <TopTabs
                    tabs={tabsConfig}
                    shouldAnimate={true}
                    topTabsText="text-[16px]"
                    initial={0}
                    className="px-4"
                    border="partial"
                >
                    <Stonk100Details handleTradePress={handleTradePress} wsData={wsData} />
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
