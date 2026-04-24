import { View, Pressable, ScrollView } from 'react-native'
import { HStack } from '@/components/ui'
import TabView from '@/components/TabView'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import { useDispatch } from 'react-redux'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import navigation from '@/navigation/navigation'
import { getStockContractDetailBySymbol } from '@/api/contract'
import ContractDialog, {
    CONTRACT_DIALOG_INITIAL_TAB,
} from '@/views/contract/components/ContractDialog'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import ContractHeader from '@/views/contract/components/ContractHeader'
import { useTradingData } from '@/hooks/useTradingData'
import { setCurrentContract } from '@/store/slices/contractslices'
import BackIcon from '@/assets/icon/BackIcon'

export default function ContractDetails({ route }) {
    const bottomCardRef = useRef(null)
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const dispatch = useDispatch()
    const fetchSeqRef = useRef(0)
    const routeContractInfo = route.params?.contractInfo
    const detailSymbol = route.params?.symbol
    const [detailContract, setDetailContract] = useState(
        routeContractInfo?.symbol && String(routeContractInfo.symbol) === String(detailSymbol)
            ? routeContractInfo
            : null,
    )
    const [isFavorite, setIsFavorite] = useState(routeContractInfo?.is_favorite)
    const detailContractRef = useRef(detailContract)
    const headerContract = useMemo(
        () =>
            detailContract
                ? {
                      ...detailContract,
                      is_favorite: isFavorite ?? detailContract.is_favorite,
                  }
                : null,
        [detailContract, isFavorite],
    )
    // const headerContract = useMemo(() => {
    //     if (detailContract?.symbol === detailSymbol) return detailContract
    //     if (currentContract?.symbol === detailSymbol) return currentContract
    //     return { symbol: detailSymbol, type: route.params?.type }
    // }, [currentContract, detailContract, detailSymbol, route.params?.type])

    useTradingData([])

    useEffect(() => {
        detailContractRef.current = headerContract
    }, [headerContract])

    const handleTradePress = useCallback(() => {
        navigation.replace('BottomTabs', {
            screen: 'ContractPage',
            params: {
                symbol: detailSymbol,
                contractInfo: detailContractRef.current,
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

        if (
            routeContractInfo?.symbol &&
            String(routeContractInfo.symbol) === String(detailSymbol)
        ) {
            setDetailContract(routeContractInfo)
            setIsFavorite(routeContractInfo.is_favorite)
            dispatch(setCurrentContract({ ...routeContractInfo }))
            return () => {
                isActive = false
            }
        }

        setDetailContract(null)
        setIsFavorite(undefined)

        getStockContractDetailBySymbol(detailSymbol)
            .then((res) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                setDetailContract({ ...res.data })
                setIsFavorite(res.data?.is_favorite)
                dispatch(setCurrentContract({ ...res.data }))
            })
            .catch((err) => {
                if (!isActive || fetchSeq !== fetchSeqRef.current) return
                console.log('getStockContractDetailBySymbol error:', err)
            })

        return () => {
            isActive = false
        }
    }, [dispatch, detailSymbol, routeContractInfo])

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

    console.log('headerContract.coType', headerContract)
    return (
        <>
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <HStack className="items-center w-full px-4 gap-1">
                    <Pressable className="font-bold" onPress={handleTradePress}>
                        <BackIcon />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <ContractHeader
                            contractInfo={headerContract}
                            onFavoriteChange={setIsFavorite}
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
                initialActiveTab={
                    headerContract && headerContract.type == 1
                        ? CONTRACT_DIALOG_INITIAL_TAB.RWA_FUTURES
                        : CONTRACT_DIALOG_INITIAL_TAB.CRYPTO_FUTURES
                }
                onSelect={(symbol) => {
                    navigation.navigate('ContractDetails', { symbol })
                }}
            />
        </>
    )
}
