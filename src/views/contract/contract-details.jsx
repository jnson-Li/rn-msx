import { View, Pressable, ScrollView } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { HStack } from '@/components/ui'
import Stonk100Details from '@/views/contract/components/Stonk100Details'
import AppText from '@/components/AppText'
import { useDispatch } from 'react-redux'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import navigation from '@/navigation/navigation'
import { getStockContractDetailBySymbol } from '@/api/contract'
import ContractDialog, {
    CONTRACT_DIALOG_INITIAL_TAB,
} from '@/views/contract/components/ContractDialog'
import { useTranslation } from 'react-i18next'
import { useIsFocused } from '@react-navigation/native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import ContractHeader from '@/views/contract/components/ContractHeader'
import { useTradingData } from '@/hooks/useTradingData'
import { setCurrentContract } from '@/store/slices/contractslices'
import BackIcon from '@/assets/icon/BackIcon'
import { vars } from 'nativewind'

const FIXED_DARK_COLORS = vars({
    '--bg-color': '#000000',
    '--color-text': '#ffffff',
    '--color-text-subtle': 'rgba(255, 255, 255, 0.5)',
    '--color-text-up': '#00C805',
    '--color-text-down': '#FF5000',
    '--color-text-perpetual': '#FEAE2B',
    '--color-bg-perpetual-t16': 'rgba(254, 174, 43, 0.20)',
    '--color-border-line': 'rgba(255, 255, 255, 0.12)',
})

const FIXED_DARK_BACKGROUND = '#000000'
const FIXED_DARK_TEXT = '#ffffff'

export default function ContractDetails({ route }) {
    const bottomCardRef = useRef(null)
    const [contractPickerOpen, setContractPickerOpen] = useState(false)
    const { t } = useTranslation()
    const isFocused = useIsFocused()
    const insets = useSafeAreaInsets()
    const dispatch = useDispatch()
    const fetchSeqRef = useRef(0)
    const routeContractInfo = route.params?.contractInfo
    const detailSymbol = route.params?.symbol
    const marketCategoryKey = route.params?.marketCategoryKey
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

    /** 现货数字货币详情：返回上一页；其它入口仍回合约 Tab */
    const handleBackPress = useCallback(() => {
        if (marketCategoryKey === 'crypto') {
            navigation.goBack()
            return
        }
        handleTradePress()
    }, [marketCategoryKey, handleTradePress])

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

    /** 仅行情「现货数字货币」进详情：无下拉、无底部交易；合约 Tab 进详情保持原样 */
    const isSpotCryptoDetailLayout = useMemo(
        () => marketCategoryKey === 'crypto',
        [marketCategoryKey],
    )

    return (
        <View style={[FIXED_DARK_COLORS, { flex: 1, backgroundColor: FIXED_DARK_BACKGROUND }]}>
            <StatusBar style="light" translucent={true} backgroundColor={FIXED_DARK_BACKGROUND} />
            <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
                <HStack
                    className="items-center w-full gap-1 px-4"
                    style={{ paddingTop: insets.top }}
                >
                    <Pressable className="font-bold" onPress={handleBackPress}>
                        <BackIcon fill={FIXED_DARK_TEXT} />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <ContractHeader
                            contractInfo={headerContract}
                            spotCryptoDetailLayout={isSpotCryptoDetailLayout}
                            onFavoriteChange={setIsFavorite}
                            forceFavoriteDark
                            contractPickerOpen={contractPickerOpen}
                            onPressOpen={
                                isSpotCryptoDetailLayout
                                    ? undefined
                                    : () => {
                                          setContractPickerOpen(true)
                                          bottomCardRef.current?.present()
                                      }
                            }
                            previewContractAssetsRef={bottomCardRef}
                            isFocused={isFocused}
                            isShow={false}
                            useInternalData={false}
                        />
                    </View>
                </HStack>

                <View className="flex-1">
                    <View className="px-4 py-2 ">
                        <View style={{ alignSelf: 'flex-start' }}>
                            <AppText
                                className="text-[16px]"
                                style={{ color: FIXED_DARK_TEXT }}
                                fontFamily="medium"
                            >
                                {t('commonall_resultpage_title_details')}
                            </AppText>
                            <View
                                className="mt-3 h-[2px]"
                                style={{ backgroundColor: FIXED_DARK_TEXT }}
                            />
                        </View>
                    </View>
                    <Stonk100Details
                        contractInfo={detailContract}
                        onChangeTradePress={handleTradePress}
                        hideTradeButton={isSpotCryptoDetailLayout}
                    />
                </View>
            </ScrollView>
            {!isSpotCryptoDetailLayout ? (
            <ContractDialog
                ref={bottomCardRef}
                onContractPickerOpenChange={setContractPickerOpen}
                forceDark
                initialActiveTab={
                    headerContract && headerContract.type == 1
                        ? CONTRACT_DIALOG_INITIAL_TAB.RWA_FUTURES
                        : CONTRACT_DIALOG_INITIAL_TAB.CRYPTO_FUTURES
                }
                onSelect={(symbol) => {
                    navigation.navigate('ContractDetails', { symbol })
                }}
            />
            ) : null}
        </View>
    )
}
