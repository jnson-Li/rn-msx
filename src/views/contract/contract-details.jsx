import { View, Pressable, ScrollView } from 'react-native'
import { HStack } from '@/components/ui'
import TabView from '@/components/TabView'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import { useSelector, useDispatch } from 'react-redux'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import navigation, { navigationRef } from '@/navigation/navigation'
import { getStockContractDetailBySymbol } from '@/api/contract'
import ContractDialog from '@/views/contract/components/ContractDialog'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import ContractHeader from '@/views/contract/components/ContractHeader'
import { useTradingData } from '@/hooks/useTradingData'
import { setCurrentContract } from '@/store/slices/contractslices'
import BackIcon from '@/assets/icon/BackIcon'

export default function ContractDetails({ route }) {
    const currentContract = useSelector((state) => state.contract.currentContract)
    const bottomCardRef = useRef(null)
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const fetchSeqRef = useRef(0)
    const [detailContract, setDetailContract] = useState(null)
    const detailSymbol = route.params?.symbol
    // const headerContract = useMemo(() => {
    //     if (detailContract?.symbol === detailSymbol) return detailContract
    //     if (currentContract?.symbol === detailSymbol) return currentContract
    //     return { symbol: detailSymbol, type: route.params?.type }
    // }, [currentContract, detailContract, detailSymbol, route.params?.type])

    useTradingData([])

    const handleTradePress = useCallback(() => {
        navigation.navigate('BottomTabs', {
            screen: 'ContractPage',
            params: {
                symbol: detailSymbol,
            },
        })
    }, [detailSymbol])

    // const handleBackPress = useCallback(() => {
    //     if (navigationRef.isReady() && navigationRef.canGoBack()) {
    //         navigation.goBack()
    //         return
    //     }

    //     handleTradePress()
    // }, [handleTradePress])

    useEffect(() => {
        if (!detailSymbol) return

        const fetchSeq = ++fetchSeqRef.current
        let isActive = true
        setDetailContract(null)

        getStockContractDetailBySymbol(detailSymbol)
            .then((res) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                setDetailContract({ ...res.data })
                dispatch(setCurrentContract({ ...res.data }))
            })
            .catch((err) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                console.log('getStockContractDetailBySymbol error:', err)
            })

        return () => {
            isActive = false
        }
    }, [dispatch, detailSymbol])

    const tabsConfig = useMemo(
        () => [
            {
                title: t('commonall_resultpage_title_details'),
                component: () => (
                    <Stonk100Details
                        contractInfo={detailContract}
                        onChangeTradePress={handleTradePress}
                    />
                ),
            },
        ],
        [t, detailContract, handleTradePress],
    )

    return (
        <>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <HStack className="items-center w-full px-4 gap-1">
                    <Pressable className="font-bold" onPress={handleTradePress}>
                        <BackIcon />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <ContractHeader
                            contractInfo={detailContract}
                            onPressOpen={() => {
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
                />
            </ScrollView>
            <ContractDialog
                ref={bottomCardRef}
                onSelect={(symbol) => {
                    navigation.navigate('ContractDetails', { symbol })
                }}
            />
        </>
    )
}
