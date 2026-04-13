import { View, Text, StyleSheet } from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { queryUsStocksDetail, queryUsStocksList } from '@/api/us-trade.js'
import DetailHeader from './components/DetailHeader'
import { KLinePage } from '../KLine'
import {
    proportionalScale,
    proportionalVerticalScale,
    proportionalFontScale,
} from '@/utils/size-matters'
import AppButton from '@/components/AppButton'
import { useNavigation, useIsFocused } from '@react-navigation/native'
import { emitter } from '@/utils/bus'
import { HStack } from '@/components/ui'
import Separator from '@/components/Separator'
import SearchStonksList from '@/views/home/components/SearchStonksList'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        paddingTop: proportionalVerticalScale(16),
    },
    chartContainer: {
        flex: 1,
    },
    authButton: {
        height: proportionalVerticalScale(44),
        marginHorizontal: proportionalVerticalScale(16),
        marginVertical: proportionalVerticalScale(16),
        borderRadius: proportionalVerticalScale(22),
    },
    authButtonText: {
        fontSize: proportionalFontScale(14),
    },
    dragIndicator: {
        width: proportionalScale(40),
        marginBottom: proportionalVerticalScale(12),
    },
    sheetTitle: {
        fontSize: proportionalFontScale(20),
        lineHeight: proportionalFontScale(28),
        paddingHorizontal: proportionalScale(16),
        paddingVertical: proportionalVerticalScale(4),
    },
})

const Stonks100ChartDetails = ({ route }) => {
    const detailInfo = route?.params?.params || route?.params || {}
    const { i18n, t } = useTranslation()
    const [currentUS, setCurrentUS] = useState({})
    const navigation = useNavigation()
    const isFocused = useIsFocused()
    const [searchListModel, setSearchListModel] = useState(false)

    const searchListModelOpen = useCallback(() => {
        setSearchListModel(true)
    }, [])
    const searchListModelClose = useCallback(() => {
        setSearchListModel(false)
    }, [])

    useEffect(() => {
        if (!isFocused) return
        const openSearch = () => searchListModelOpen()
        emitter.on('OPEN_RWA_SEARCH', openSearch)
        return () => {
            emitter.off('OPEN_RWA_SEARCH', openSearch)
        }
    }, [searchListModelOpen, isFocused])

    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(detailInfo.symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                setCurrentUS(res.data)
                return true
            }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        }
    }

    const getStock = async () => {
        queryUsStocksList({
            page: 1,
            pageSize: 2,
        }).then((res) => {
            if (res.data.data) {
                setCurrentUS(res.data.data[0])
            } else {
                setCurrentUS({ symbol: 'AAPL' })
            }
        })
    }

    const fetchData = async () => {
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) {
                setCurrentUS(detailInfo)
                return
            }

            if (Object.keys(detailInfo)?.length === 1 && detailInfo.symbol) {
                const res = await getStockDetail()
                if (res) return
            }
        }

        await getStock()
    }

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol, i18n.language])

    return (
        <SafeAreaView
            edges={['top', 'bottom']}
            className="flex-1 bg-[--bg-color]"
            style={styles.safeArea}
        >
            <DetailHeader currentUS={currentUS} showChartButton={false} />
            <View style={styles.chartContainer}>
                <KLinePage symbol={currentUS?.symbol} type={1} />
            </View>
            <AppButton
                style={styles.authButton}
                textStyle={styles.authButtonText}
                textClassName=""
                onPress={() => {
                    navigation.navigate('Stonks100DetailsV2', currentUS)
                }}
                type="green"
            >
                {t('commonall_enterfield_btn_trade')}
            </AppButton>

            <Actionsheet
                isOpen={searchListModel}
                snapPoints={[80]}
                onClose={() => searchListModelClose()}
            >
                <ActionsheetBackdrop className="bg-[#000000]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator
                            className="bg-[--color-text]"
                            style={styles.dragIndicator}
                        />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="justify-between items-center w-full">
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={styles.sheetTitle}
                            >
                                RWA
                            </Text>
                        </HStack>
                        <Separator />
                        <SearchStonksList
                            navigation={navigation}
                            close={searchListModelClose}
                            detailsRouteName="Stonks100ChartDetailsV2"
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </SafeAreaView>
    )
}

export default Stonks100ChartDetails
