import { Text, View, FlatList, TouchableOpacity } from 'react-native'
import { Image } from 'expo-image'
import SkeletonLoading from 'expo-skeleton-loading'
import Icon from '@/components/Icon'
import { useTranslation } from 'react-i18next'
import { HStack, VStack, Spinner } from '@/components/ui'
import { useEffect, useState, useMemo, useCallback } from 'react'
import SOL from '@/assets/images/chain-logo/SOL.png'
import ETH from '@/assets/images/chain-logo/ETH.png'
import BSC from '@/assets/images/chain-logo/BSC.png'
import Base from '@/assets/images/chain-logo/Base.png'
import TRON from '@/assets/images/chain-logo/TRON.png'
import SortIcon from '@/assets/icon/SortIcon'
import useSortType from '@/hooks/useSortType'
import { formatNumber, addressAbbreviationOther } from '@/utils/utils.js'
import { isGreaterThanZero, formatNumberCustom } from '@/utils/data.js'
import useCopyText from '@/hooks/useCopyText'
const envImg = process.env.EXPO_PUBLIC_APP_VARIANT
const ITEM_HEIGHT = 60
import { getTokenList, authAttentionList } from '@/api/market'
import { useSelector, useDispatch } from 'react-redux'
import { setTokenListStore, setStonk100ListStore } from '@/store/slices/homeslices'
import { setChainId } from '@/store/slices/userslices'
import useThrottle from '../../../hooks/useThrottle'
import DropdownSelector from '@/components/DropdownSelector'
import frameLightPic from '@/assets/images/frame-light.png'
import frameDarkPic from '@/assets/images/frame-dark.png'
import { throttle, orderBy } from 'lodash-es'

const TokenList = (props) => {
    const { t, i18n } = useTranslation()
    const dispatch = useDispatch()

    const timeList = [
        {
            label: t('swaptrade_market_dropdown_5m'),
            key: '5m',
        },
        {
            label: t('swaptrade_market_dropdown_1h'),
            key: '1h',
        },
        {
            label: t('swaptrade_market_dropdown_4h'),
            key: '4h',
        },
        {
            label: t('swaptrade_market_dropdown_24h'),
            key: '24h',
        },
    ]
    const classifyList = [
        {
            label: t('swaptrade_market_segmentedctl_trending'),
            key: '2',
        },
        {
            label: t('swaptrade_market_segmentedctl_top_searches'),
            key: '1',
        },
        {
            label: t('chart_tooltip_triggerprice_lastprice'),
            key: '3',
        },
    ]
    const chainList = [
        {
            label: SOL,
            key: 'SOL',
            ChainId: '501',
        },
        {
            label: BSC,
            key: 'BSC',
            ChainId: '56',
        },
        {
            label: ETH,
            key: 'ETH',
            ChainId: '1',
        },
        {
            label: Base,
            key: 'Base',
            ChainId: '8453',
        },
        {
            label: TRON,
            key: 'TRON',
            ChainId: '195',
        },
    ]
    const theme = useSelector((state) => state.user.theme)
    const { copyToClipboard, isCopied, closeAlert } = useCopyText()
    const [loadMoreLoading, setLoadMoreLoading] = useState(false)
    const [dataLoading, setDataLoading] = useState(false)
    const [hasMore, setHasMore] = useState(true)

    const [refreshing, setRefreshing] = useState(false)
    const [entrustType, setEntrustType] = useState(timeList[3])
    const [currentChain, setCurrentChain] = useState(chainList[0])
    const [currentClassify, setCurrentClassify] = useState(classifyList[0])
    const { tokenList } = useSelector((state) => state.home)
    // const { chainId } = useSelector((state) => state.user)
    // const [chainId, setChainId ] = useState('501')
    const [activeTab, setActiveTab] = useState(2)
    const [page, setPage] = useState(1)

    useEffect(() => {
        fetchData()
    }, [activeTab, currentChain.ChainId])

    const loadMoreThrottled = useMemo(
        () =>
            throttle(
                () => {
                    loadMore()
                },
                3000,
                { leading: true },
            ), // 禁用首次立即执行
        [loadMoreLoading, page],
    )
    const sortedTokenList = (sortType, sortitem) => {
        console.log('[ sortType ] >', sortType, sortitem)
        let type = null
        switch (sortType) {
            case 'asc':
                type = 'desc'
                break
            case 'desc':
                type = null
                break
            case 'default':
                type = 'asc'
                break
        }
        const sortedUsers = orderBy(
            tokenList,
            [sortitem], // 先按 profile.age 升序，再按 name 升序
            [type],
        )
        dispatch(setTokenListStore(sortedUsers))
    }

    const fetchData = () => {
        if (!hasMore) {
            setRefreshing(true)
        }
        console.log('[ activeTab ] >', activeTab, currentChain.ChainId)

        getTokenList({ chain: currentChain.ChainId, page: 1, type: activeTab })
            .then((res) => {
                console.log('getTokenList', res.data[0])
                if (res.data && res.data.length > 0) {
                    dispatch(setTokenListStore(res.data))
                } else {
                    dispatch(setTokenListStore([]))
                }
                if (res.data && res.data.length >= 20) {
                    setPage(2)
                } else {
                    setPage(1)
                }
            })
            .catch((error) => {
                console.log('[ getTokenListerror ] >', error)
            })
            .finally(() => {
                setRefreshing(false)
                setHasMore(false)
            })
    }
    // const getfollowData = () => {
    //     if (dataLoading) return
    //     setDataLoading(true)
    //     authAttentionList()
    //         .then((res) => {
    //             console.log('getfollowData', res)
    //             if (res.data && res.data.length > 0) {
    //                 dispatch(setTokenListStore(res.data))
    //             } else {
    //                 dispatch(setTokenListStore([]))
    //             }
    //         })
    //         .catch((error) => {
    //             console.log('[ getfollowData-error ] >', error)
    //         })
    //         .finally(() => {
    //             // setRefreshing(false)
    //             setDataLoading(false)
    //         })
    // }
    // console.log('[ envImg ] >', envImg)
    const loadMore = () => {
        console.log('[ loadMore ] >', page)
        getTokenList({ chain: currentChain.ChainId, page: page, type: activeTab })
            .then((newData) => {
                if (newData.data.length && newData.data.length > 0) {
                    // console.log('[ tokenList-tokenList ] >', tokenList[0])
                    // console.log('[ tokenList-newData ] >', newData.data[0])
                    const uniqueArray = Object.values(
                        [...tokenList, ...newData.data].reduce((acc, obj) => {
                            acc[obj.id] = obj // 以 id 为键，后出现的会覆盖前者
                            return acc
                        }, {}),
                    )
                    dispatch(setTokenListStore(uniqueArray))
                }
                if (newData.data && newData.data.length >= 20) {
                    setPage(page + 1)
                }
            })
            .catch((error) => {
                console.error('[ tokenListerror ] >', error)
            })
            .finally(() => {
                setLoadMoreLoading(false)
            })
    }

    const getMoreData = () => {
        if (loadMoreLoading || page <= 1) return
        setLoadMoreLoading(true)
        loadMoreThrottled()
    }

    const refreshData = () => {
        console.log('[ 刷新调用 ] >')
        fetchData()
    }
    return (
        <View className="flex-1">
            <View className="flex-row items-center justify-between w-full">
                <View className="flex-row items-center justify-between w-44">
                    <DropdownSelector
                        renderTrigger={() => (
                            <View className="flex-row items-center justify-between gap-2 px-4 rounded-md h-14 ">
                                <Text className="text-[12px] text-[--color-text-weak]">
                                    {entrustType.label}
                                </Text>
                                <Icon
                                    className=" text-[--color-text-weak]"
                                    size={14}
                                    icon="&#xe640;"
                                />
                            </View>
                        )}
                        renderItem={(item) => (
                            <HStack className="items-center justify-center w-full h-12">
                                <Text className="text-[12px] text-[--color-text]">
                                    {item.label}
                                </Text>
                            </HStack>
                        )}
                        options={timeList}
                        defaultSelectedKey={entrustType.key}
                        dropdownStyle={{ top: 40, left: 10, width: 80 }}
                        onSelect={(opction) => {
                            setEntrustType(opction)
                            // console.log('选中:', opction)
                        }}
                    />

                    <Text className="h-4 border-r border-[--color-text-weak]"></Text>

                    <DropdownSelector
                        renderTrigger={() => (
                            <View className="flex-row items-center justify-between gap-2 px-4 rounded-md h-14 ">
                                <Icon
                                    className="text-[--color-text-weak]"
                                    size={14}
                                    icon="&#xe619;"
                                />
                                <Text className="text-[12px] text-[--color-text-weak]">
                                    {currentClassify.label}
                                </Text>
                                <Icon
                                    className="text-[--color-text-subtle]"
                                    size={14}
                                    icon="&#xe640;"
                                />
                            </View>
                        )}
                        renderItem={(item) => (
                            <HStack className="items-center justify-center w-full h-12">
                                <Text className="text-[12px] text-[--color-text]">
                                    {item.label}
                                </Text>
                            </HStack>
                        )}
                        options={classifyList}
                        defaultSelectedKey={currentClassify.key}
                        onSelect={(opction) => {
                            setCurrentClassify(opction)
                            setActiveTab(Number(opction.key))
                        }}
                    />
                </View>

                <DropdownSelector
                    renderTrigger={() => (
                        <View className="flex-row items-center justify-center w-14 h-8 rounded-3xl bg-[--color-background-primary100]">
                            <Image
                                source={currentChain.label}
                                style={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: 16,
                                }}
                                contentFit="contain"
                            />
                            <Icon
                                className="text-[--color-text-subtle]"
                                size={14}
                                icon="&#xe62a;"
                            />
                        </View>
                    )}
                    renderItem={(item) => (
                        <HStack className="items-center justify-center h-10 pl-2">
                            <Image
                                source={item.label}
                                style={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: 16,
                                    marginRight: 8,
                                }}
                                contentFit="contain"
                            />
                            <Text className={`text-[--color-text] text-[14px] font-[500]`}>
                                {item.key}
                            </Text>
                        </HStack>
                    )}
                    options={chainList}
                    defaultSelectedKey={currentChain.key}
                    dropdownStyle={{ top: 40, right: 10, width: 100 }}
                    onSelect={(opction) => {
                        setCurrentChain(opction)
                        dispatch(setChainId(opction.ChainId))
                        console.log('[ 变了 ] >', opction.ChainId)
                    }}
                />
            </View>
            <View className="flex-row w-full py-4">
                <View className="flex-row items-center justify-between flex-1">
                    <Text className="text-[--color-text-subtle] text-[12px]">
                        {t('swaptrade_market_item_name')}
                    </Text>

                    <ListTitle
                        title={t('commonall_enterfield_title_price')}
                        sortedTokenList={sortedTokenList}
                        sortitem={'attributes.base_token_price_usd'}
                    />
                </View>

                <ListTitle
                    title={t('ok_component_okline_common_change')}
                    className="justify-end w-32"
                    sortedTokenList={sortedTokenList}
                    sortitem={'attributes.price_change_percentage.h24'}
                />
            </View>
            {hasMore ? (
                <FlatList
                    data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
                    renderItem={({ item, index }) => (
                        <SkeletonLoading background={'#d9d9d9'} highlight={'#ffffff'}>
                            <View className="flex flex-row items-center justify-between py-4">
                                <View className="flex-row items-center justify-between flex-1">
                                    <View className="flex flex-row items-center justify-between">
                                        <View className="relative mr-2 w-10 h-10 bg-[--color-background-primary100] rounded-full "></View>
                                        <View className="flex-col gap-1">
                                            <View className="w-20 h-4 bg-[--color-background-primary100] rounded"></View>
                                            <View className="w-28 h-3 bg-[--color-background-primary100] rounded"></View>
                                        </View>
                                    </View>
                                    <View className="h-4 w-20 bg-[--color-background-primary100] rounded"></View>
                                </View>
                                <View className="items-end w-32 h-4">
                                    <View className="w-12 h-4 bg-[--color-background-primary100] rounded"></View>
                                </View>
                            </View>
                        </SkeletonLoading>
                    )}
                    keyExtractor={(item, index) => index.toString()}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <FlatList
                    data={tokenList}
                    renderItem={({ item, index }) => (
                        <View
                            className="flex flex-row items-center justify-between"
                            style={{ height: ITEM_HEIGHT }}
                        >
                            <View className="flex-row items-center justify-between flex-1">
                                <View className="flex flex-row items-center justify-between">
                                    <View className="relative mr-2">
                                        <Image
                                            source={item.type}
                                            style={{
                                                width: 32,
                                                height: 32,
                                                borderRadius: 16,
                                            }}
                                            contentFit="contain"
                                            transition={1000}
                                            cachePolicy={envImg == 'development' ? 'none' : 'disk'}
                                        />
                                        <Image
                                            source={currentChain.label}
                                            style={{
                                                position: 'absolute',
                                                bottom: 0,
                                                right: 0,
                                                width: 12,
                                                height: 12,
                                                borderRadius: 10,
                                            }}
                                            contentFit="contain"
                                        />
                                    </View>
                                    <View className="flex-col">
                                        <Text className="text-[14px] font-medium text-[--color-text]">
                                            {item.attributes.name}
                                        </Text>
                                        <View className="flex flex-row items-center">
                                            <Text className="text-[--color-text-subtle] text-[12px]">
                                                {addressAbbreviationOther(item.attributes.address)}
                                            </Text>

                                            <TouchableOpacity
                                                onPress={() => {
                                                    copyToClipboard(item.attributes.address)
                                                }}
                                            >
                                                <Icon
                                                    icon="&#xe624;"
                                                    className="text-[--color-text-subtle]"
                                                />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                                <Text className="text-[14px] font-medium text-[--color-text]">{`$${formatNumberCustom(
                                    item?.attributes?.base_token_price_usd,
                                )}`}</Text>
                            </View>
                            <View className="flex-row justify-end w-32">
                                <Text
                                    className={`font-medium ${
                                        isGreaterThanZero(
                                            item?.attributes?.price_change_percentage?.h24,
                                        ) > 0
                                            ? 'text-[--color-text-up]'
                                            : 'text-[--color-text-down]'
                                    }`}
                                >
                                    {item?.attributes?.price_change_percentage?.h24 > 0 ? '+' : ''}
                                    {formatNumber(
                                        item?.attributes?.price_change_percentage?.h24,
                                        2,
                                    )}
                                    %
                                </Text>
                            </View>
                        </View>
                    )}
                    ListFooterComponent={
                        loadMoreLoading ? (
                            <View className="items-center justify-center w-full h-10">
                                <Spinner size="small" color="#afafaf" />
                            </View>
                        ) : (
                            tokenList.length != 0 && (
                                <View className="items-center justify-center w-full h-10">
                                    <Text className="text-[--color-text-subtle]">
                                        {t('no_more_data')}
                                    </Text>
                                </View>
                            )
                        )
                    }
                    ListEmptyComponent={
                        !refreshing &&
                        !hasMore && (
                            <View className="flex-col items-center justify-center flex-1">
                                <Image
                                    source={theme == 'light' ? frameLightPic : frameDarkPic}
                                    style={{
                                        width: 200,
                                        height: 200,
                                    }}
                                    contentFit="contain"
                                />
                                <Text className="text-[16px] font-medium text-center text-[--color-text]">
                                    {t('colisting_list_text_nodata')}
                                </Text>
                            </View>
                        )
                    }
                    keyExtractor={(item, index) => item.id}
                    showsVerticalScrollIndicator={false}
                    initialNumToRender={15}
                    refreshing={refreshing}
                    onEndReached={getMoreData}
                    onEndReachedThreshold={0.1}
                    getItemLayout={(data, index) => ({
                        length: ITEM_HEIGHT,
                        offset: ITEM_HEIGHT * index,
                        index,
                    })}
                    onRefresh={() => {
                        refreshData()
                    }}
                />
            )}
        </View>
    )
}

const ListTitle = ({ title, sortedTokenList, className, sortitem }) => {
    const { t, i18n } = useTranslation()
    const { changeStyleStatusBar, styleStatusBar } = useSortType()
    console.log('[ styleStatusBarListTitle ] >', styleStatusBar)
    useEffect(() => {
        sortedTokenList(styleStatusBar, sortitem)
    }, [styleStatusBar])
    return (
        <TouchableOpacity
            onPress={() => {
                changeStyleStatusBar()
            }}
        >
            <HStack className={`items-center ${className}`}>
                <Text className="text-[--color-text-subtle] text-[12px]">{title}</Text>

                <SortIcon themeType={styleStatusBar} />
            </HStack>
        </TouchableOpacity>
    )
}

export default TokenList
