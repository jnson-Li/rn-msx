import React from 'react'
import { View, Text, Pressable, FlatList, RefreshControl, Platform, StyleSheet } from 'react-native'
import { useState, useEffect, useRef } from 'react'
import { HStack, VStack } from '@/components/ui'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { useSelector, useDispatch } from 'react-redux'
import { setMyAcctPosList } from '@/store/slices/dealslices'
import { stockMyAcctPos, stockMySpotPos } from '@/api/us-trade'
import AlignAndroidText from '@/components/AlignAndroidText'
import SortIcon from '@/assets/icon/SortIcon'
import { emitter } from '@/utils/bus.js'
import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'
import NoDataIcon from '@/assets/icon/NoDataIcon'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)
const scaleUpFont = (size) => proportionalFontScale(size)

const CurrentHoldings = () => {
    const { t } = useTranslation()
    const [loading, setLoading] = useState(false)
    const theme = useSelector((state) => state.user.theme)
    const dispatch = useDispatch()
    const { myAcctPosList } = useSelector((state) => state.deal)
    const [dataList, setDataList] = useState(myAcctPosList)
    const [orderType, setOrderType] = useState('')
    const countRef = useRef(0)
    const [orderList, setOrderList] = useState([0, 0, 0, 0])
    const getSortType = () => {
        let sorted = [...myAcctPosList]
        switch (countRef.current) {
            case 1:
                sorted.sort(
                    (a, b) =>
                        parseFloat(orderType == 'balance' ? b.balance : b.pnlRatio) -
                        parseFloat(orderType == 'balance' ? a.balance : a.pnlRatio),
                )
                break
            case 2:
                sorted.sort(
                    (a, b) =>
                        parseFloat(orderType == 'balance' ? a.balance : a.pnlRatio) -
                        parseFloat(orderType == 'balance' ? b.balance : b.pnlRatio),
                )
                break
            case 'default':
                sorted = myAcctPosList
                break
        }
        setDataList(sorted)
    }

    const orderBtn = (key) => {
        if (key != orderType) {
            countRef.current = 1
        } else {
            countRef.current++
        }
        setOrderType(key)
        if (countRef.current > 2) {
            countRef.current = 0
        }
        switch (key) {
            case 'balance':
                setOrderList([countRef.current, 0])
                break
            case 'pAndl':
                setOrderList([0, countRef.current])
                break
            default:
                setOrderList([0, 0])
                break
        }
    }

    const getStockMyAcctPos = async () => {
        setLoading(true)
        try {
            const res = await stockMySpotPos({
                symbol: '',
                userId: 1,
            })

            if (res.extra.code == 0) {
                if (res.data.items == null) {
                    dispatch(setMyAcctPosList([]))
                } else {
                    dispatch(setMyAcctPosList(res.data.items))
                }
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (myAcctPosList.length !== 0) {
            getSortType()
        }
    }, [myAcctPosList, orderType, countRef.current])

    useEffect(() => {
        if (myAcctPosList.length == 0) {
            getStockMyAcctPos()
        }
        emitter.on('DEALS_DONE', getStockMyAcctPos)
        return () => emitter.off('DEALS_DONE', getStockMyAcctPos)
    }, [])

    return (
        <View style={styles.root}>
            <HStack className="items-center" style={styles.headerRow}>
                <View style={[{ flex: 1.1 }, styles.columnStart]}>
                    <AlignAndroidText
                        className="text-[--color-text-weak]"
                        style={styles.sortHeaderText}
                    >
                        {t('commonall_enterfield_title_token')}/{t('commonall_filter_title_price')}
                    </AlignAndroidText>
                </View>
                <Pressable
                    onPress={() => {
                        orderBtn('balance')
                    }}
                    className="items-start"
                    style={[styles.headerColumnPressable, { flex: 0.8 }, , styles.columnStart]}
                >
                    <HStack className="items-center">
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={styles.sortHeaderText}
                        >
                            {t('commonall_enterfield_title_balance')}
                        </AlignAndroidText>
                        <SortIcon themeType={orderList[0]} />
                    </HStack>
                </Pressable>
                <Pressable
                    onPress={() => {
                        orderBtn('pAndl')
                    }}
                    className="items-center"
                    style={[styles.headerColumnPressable, styles.pnlColumn, styles.columnCenter]}
                >
                    <HStack className="items-center">
                        <AlignAndroidText
                            className="text-[--color-text-weak]"
                            style={styles.sortHeaderText}
                        >
                            {t('stonks_unrealized_profit_loss')}
                        </AlignAndroidText>
                        <SortIcon themeType={orderList[1]} />
                    </HStack>
                </Pressable>
                <View style={[{ flex: 0.5 }, styles.columnEnd]}>
                    <AlignAndroidText
                        className="text-[--color-text-weak]"
                        style={styles.sortHeaderText}
                    >
                        {t('stonks_cost_price')}
                    </AlignAndroidText>
                </View>
            </HStack>
            <FlatList
                data={dataList}
                scrollEnabled={false}
                contentContainerStyle={dataList.length === 0 ? styles.emptyListContent : undefined}
                renderItem={({ item, index }) => (
                    <HStack key={index} className="items-center" style={styles.listRow}>
                        <VStack
                            className="justify-evenly"
                            style={[styles.valueColumn, styles.tokenColumn, styles.columnStart]}
                        >
                            <HStack className="items-center">
                                <Text
                                    className="font-[500] text-[--color-text]"
                                    style={styles.primaryText}
                                >
                                    {item?.symbol === 'USDT' ? item?.symbol : item?.symbol + '.M'}
                                </Text>
                                {item?.symbol === 'USDT' ? null : (
                                    <Text
                                        className="text-[--color-text-weak]"
                                        style={styles.symbolTextWeak}
                                    >
                                        /USDT
                                    </Text>
                                )}
                            </HStack>
                            <Text
                                className="font-[500] text-[--color-text-subtle]"
                                style={styles.secondaryText}
                            >
                                {'$' + item?.price}
                            </Text>
                        </VStack>
                        <VStack
                            className="justify-evenly"
                            style={[styles.valueColumn, styles.balanceColumn, styles.columnStart]}
                        >
                            <Text
                                className="font-[500] text-[--color-text]"
                                style={styles.primaryText}
                            >
                                {item?.balance}
                            </Text>
                            <Text
                                className="font-[500] text-[--color-text-subtle]"
                                style={styles.secondaryText}
                            >
                                {'$' + item.amtTotal}
                            </Text>
                        </VStack>
                        <VStack
                            className="justify-evenly"
                            style={[styles.valueColumn, styles.pnlColumn, styles.columnCenter]}
                        >
                            <Text
                                className={`font-[500] text-left ${
                                    Number(item?.pnlRatio) > 0
                                        ? 'text-[#00C805]'
                                        : Number(item?.pnlRatio) < 0
                                          ? 'text-[#FF5000]'
                                          : 'text-[--color-text-weak]'
                                }`}
                                style={styles.primaryText}
                            >
                                {Number(item?.pnlRatio) > 0
                                    ? '+' + Number(item?.pnlRatio) + '%'
                                    : Number(item?.pnlRatio) + '%'}
                            </Text>
                            <Text
                                className={`font-[500] text-left ${
                                    Number(item?.pnlAmt) > 0
                                        ? 'text-[#00C805]'
                                        : Number(item?.pnlAmt) < 0
                                          ? 'text-[#FF5000]'
                                          : 'text-[--color-text-weak]'
                                }`}
                                style={styles.secondaryText}
                            >
                                {Number(item?.pnlAmt) > 0
                                    ? '+$' + Number(item?.pnlAmt).toFixed(2)
                                    : Number(item?.pnlAmt) < 0
                                      ? '-$' + Math.abs(Number(item?.pnlAmt)).toFixed(2)
                                      : '$' + Number(item?.pnlAmt).toFixed(2)}
                            </Text>
                        </VStack>

                        <VStack
                            className="justify-center"
                            style={[styles.valueColumn, styles.costColumn, styles.columnEnd]}
                        >
                            <Text
                                className="font-[500] text-[--color-text-weak]"
                                style={styles.primaryText}
                            >
                                ${item?.costPrice}
                            </Text>
                        </VStack>
                    </HStack>
                )}
                ListEmptyComponent={
                    <View className="flex-1 flex-col items-center justify-center">
                        <NoDataIcon size={108} fill={''} />
                        <Text
                            className="text-[12px] font-[400] text-center text-[--color-text] mt-[20px]"
                            style={styles.noDataText}
                        >
                            {t('colisting_list_text_nodata')}
                        </Text>
                    </View>
                }
                keyExtractor={(item, index) => index.toString()}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        tintColor="#d9d9d9"
                        refreshing={loading}
                        onRefresh={() => {
                            getStockMyAcctPos()
                        }}
                    />
                }
            />
        </View>
    )
}

const styles = StyleSheet.create({
    root: {
        paddingHorizontal: scaleUp(16),
    },
    headerRow: {
        marginTop: scaleUpVertical(16),
    },
    headerText: {
        fontSize: scaleUpFont(10),
        lineHeight: scaleUpFont(16),
    },
    headerColumnPressable: {
        justifyContent: 'center',
    },
    sortHeaderText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
        marginTop: Platform.OS == 'android' ? -1 : 0,
    },
    listRow: {
        marginTop: scaleUpVertical(12),
    },
    valueColumn: {
        height: scaleUpVertical(56),
    },
    tokenColumn: {
        flex: 1.35,
    },
    balanceColumn: {
        flex: 1,
    },
    pnlColumn: {
        flex: 1.2,
    },
    costColumn: {
        flex: 0.8,
    },
    columnStart: {
        alignItems: 'flex-start',
    },
    columnCenter: {
        alignItems: 'center',
    },
    columnEnd: {
        alignItems: 'flex-end',
    },
    primaryText: {
        fontSize: scaleUpFont(14),
        lineHeight: scaleUpFont(20),
    },
    secondaryText: {
        fontSize: scaleUpFont(12),
        lineHeight: scaleUpFont(16),
    },
    emptyState: {
        paddingTop: scaleUpVertical(32),
    },
    emptyImage: {
        width: scaleUp(150),
        height: scaleUp(150),
    },
    emptyText: {
        fontSize: scaleUpFont(16),
        lineHeight: scaleUpFont(22),
    },
    symbolTextWeak: {
        fontSize: scaleUpFont(10),
        lineHeight: scaleUpFont(14),
    },
    noDataText: {
        fontSize: scaleUpFont(13),
        lineHeight: scaleUpFont(19),
    },
    emptyListContent: {
        flexGrow: 1,
    },
})

export default CurrentHoldings
