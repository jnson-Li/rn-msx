import { View, Text, TouchableOpacity, ScrollView, Dimensions } from 'react-native'
import { useState, useCallback, useEffect, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useIsFocused } from '@react-navigation/native'

import TabView from '@/components/TabView'
import {
    favoriteAdd,
    favoriteDelete,
    favoriteCheck,
    queryUsStocksDetail,
    queryUsStocksList,
} from '@/api/us-trade.js'
import { setGoodsRWA } from '@/store/slices/homeslices'
import Transaction from '@/views/stonks100-details/components/Transaction'
import CurrentEntrustment from '@/views/stonks100-details/components/CurrentEntrustment'
import OrderHistory from '@/views/stonks100-details/components/OrderHistory'
import CurrentHoldings from '@/views/stonks100-details/components/CurrentHoldings'
import RenderSummaryContent from './components/RenderSummaryContent'
import { KLinePage } from '../KLine'
import DetailHeader from './components/DetailHeader'

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}
const Stonks100Details = ({ route }) => {
    const detailInfo = route?.params
    const { t, i18n } = useTranslation()
    const isFocused = useIsFocused()
    const [currentUS, setCurrentUS] = useState({})

    const getStockDetail = async () => {
        try {
            const res = await queryUsStocksDetail(detailInfo.symbol, { lang: i18n.language })
            if (res.extra.code == 0) {
                console.log('[ res.data个股详情 ] >', res.data)
                setCurrentUS(res.data)
                return true
            }
            return false
        } catch (error) {
            console.error('Error fetching stock details:', error)
            return false
        } finally {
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
        console.log('[ detailInfo ]', detailInfo, '< [ detailInfo] ] >')
        if (detailInfo && typeof detailInfo === 'object') {
            if (Object.keys(detailInfo)?.length > 1) {
                setCurrentUS(detailInfo)
                return
            } else if (Object.keys(detailInfo)?.length == 1) {
                const res = await getStockDetail()
                if (res) return
            }
        }
        // if (stonkList[0]) {
        //     setCurrentUS(stonkList[0])
        //     return
        // }
        await getStock()
    }

    useEffect(() => {
        fetchData()
    }, [detailInfo?.symbol])

    // console.log('[ searchValue ] >', searchValue)
    // console.warn('[ index---detailInfo ] >', detailInfo, currentUS?.symbol)

    // console.log('[ usSharesInput ] >', usSharesInput)

    const routes = useMemo(() => {
        console.log('[ 444455555 ] >')
        return [
            {
                title: t('commonall_enterfield_btn_trade'),
                component: Transaction,
                customProps: { currentUS: currentUS },
            },
            {
                title: t('commonall_resultpage_title_details'),
                component: KLinePage,
                customProps: { symbol: currentUS?.symbol, type: 1 },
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
            {
                title: t('stonks_summary'),
                component: RenderSummaryContent,
                customProps: {
                    symbol: currentUS?.symbol,
                },
            },
        ]
    }, [currentUS?.symbol, t, i18n.language])

    return (
        <View style={{ flex: 1 }} className="bg-[--bg-color]">
            <DetailHeader currentUS={currentUS} />
            {isFocused && <TabView tabs={routes} disabledScroll={false} />}
        </View>
    )
}

export default Stonks100Details
