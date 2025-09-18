import {
    Text,
    View,
    TouchableOpacity,
    StyleSheet,
    useWindowDimensions,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { useIsFocused } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext, useCallback } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import { queryUsStocksList, stockMyAcctPos } from '@/api/us-trade'
import TokenList from '@/views/home/components/TokenList'
import Stonks100List from '@/views/home/components/Stonks100List'
// import AddressList from '@/components/AddressList'
import { useNavigation } from '@react-navigation/core'
import Separator from '../../components/Separator'
import SearchStonksList from './components/SearchStonksList'
// import { AlertContext } from '@/layout/AlertContext'
import { getDepositAddress } from '@/api/us-trade.js'
// import AsyncStorage from '@react-native-async-storage/async-storage'
// const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window')
import { setMyAcctPosList, setStonk100ListStore, setCurrentAmount } from '@/store/slices/homeslices'
import ReceiveCommon from './components/ReceiveCommon'
import StockContractsList from '@/views/market/components/StockContractsList'
import SendModule from './components/SendModule'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'
import TabView from '@/components/TabView'
import * as MediaLibrary from 'expo-media-library'

export default function HomePage() {
    const dispatch = useDispatch()
    // const { showAlert } = useContext(AlertContext)
    const { stonkTransactionChanges, currentAmount } = useSelector((state) => state.home)
    const isFocused = useIsFocused()
    const { t, i18n } = useTranslation()
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [showBalance, setShowBalance] = useState(true)
    const [showActionsheet, setShowActionsheet] = useState(false)
    // const [contractSearch, setContractSearch] = useState(false)
    const [sendModule, setSendModule] = useState(false)
    const [receiveModule, setReceiveModule] = useState(false)
    const [tabIndex, setTabIndex] = useState(0)
    const timerAccectRef = useRef(null) // 定时器引用

    const [status, requestPermission] = MediaLibrary.usePermissions()

    const checkHandle = () => {
        if (status === null) {
            requestPermission()
        }
    }
    useEffect(() => {
        checkHandle()
    }, [])
    // const contractSearchHandleClose = useCallback(() => setContractSearch(false), [])
    // const contractSearchHandleOpen = () => setContractSearch(true)
    const handleClose = () => setShowActionsheet(false)
    const sendModuleOpen = () => setSendModule(true)
    const receiveModuleOpen = () => setReceiveModule(true)
    const sendModuleClose = () => setSendModule(false)
    const receiveModuleClose = () => setReceiveModule(false)

    const routes = [
        // { title: t('swaptrade_market_tab_tokens'), component: TokenList },
        {
            title: t('dela_stonks100'),
            component: Stonks100List,
            customProps: { categoryPosition: 'right' },
        },
        {
            title: 'RWA' + t('trade_chart_function_filter_options_futures'),
            component: StockContractsList,
        },
    ]

    // console.log('[ currentAmount ] >', currentAmount?.nowAmtTotal, isFocused)

    useEffect(() => {
        if (isFocused) {
            getStockMyAcctPos()
            timerAccectRef.current = setInterval(() => {
                getStockMyAcctPos()
            }, 8000)
        } else {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
        // if (stonkList.length === 0) {
        //     getData()
        // }
        // 获取所有键值对
        // AsyncStorage.getAllKeys().then((keys) => {
        //     AsyncStorage.multiGet(keys).then((stores) => {
        //         console.log('Storage Contents:', stores)
        //     })
        // })
        return () => {
            if (timerAccectRef.current) {
                clearInterval(timerAccectRef.current)
                timerAccectRef.current = null
            }
        }
    }, [isFocused, stonkTransactionChanges])

    const getStockMyAcctPos = async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        // console.log('[ 我的持仓首页 ] >', res.data)
        if (res.extra.code == 0) {
            dispatch(
                setCurrentAmount({
                    nowAmtTotal: res.data.nowAmtTotal,
                    pnlRate: res.data.pnlRate,
                    pnlTotal: res.data.pnlTotal,
                }),
            )
            if (res.data.items == null) {
                dispatch(setMyAcctPosList([]))
            } else {
                dispatch(setMyAcctPosList(res.data.items))
            }
        }
    }
    // const getData = () => {
    //     queryUsStocksList({ page: 1, pageSize: 10 })
    //         .then((res) => {
    //             // console.log('Stonks100Listhome', res.data.data)
    //             dispatch(setStonk100ListStore(res.data.data))
    //         })
    //         .catch((err) => {
    //             console.error('Stonks100ListError', err)
    //         })
    // }
    return (
        <View className="flex-1 bg-[--bg-color] px-4">
            <View className="flex-row items-center justify-between h-12 ">
                <Image
                    source={theme == 'light' ? logo : logoDark}
                    style={{
                        width: 190,
                        height: 48,
                    }}
                    contentFit="contain"
                />
                <TouchableOpacity onPress={() => navigation.push('HomeDrawer')}>
                    <Icon size={20} className=" text-[--color-text]" icon="&#xe625;" />
                </TouchableOpacity>
            </View>
            <HStack className="items-center w-full gap-2 mt-4 mb-2">
                <Text className="text-[--color-text-weak] font-medium text-[16px]">
                    {t('stonks_stock_account_balance')}
                </Text>
                <TouchableOpacity
                    onPress={() => {
                        setShowBalance(!showBalance)
                        console.log('[ 111 ] >', 111)
                    }}
                >
                    {showBalance ? (
                        <Icon size={20} className=" text-[--color-text-weak]" icon="&#xe679;" />
                    ) : (
                        <Icon size={20} className=" text-[--color-text-weak]" icon="&#xe67a;" />
                    )}
                </TouchableOpacity>
            </HStack>
            <HStack className="w-full my-2">
                {showBalance ? (
                    <Text className="text-[--color-text] text-[32px] font-semibold">****</Text>
                ) : (
                    <Text className="text-[--color-text] text-[32px] font-semibold">
                        {'$' + (currentAmount?.nowAmtTotal || 0)}
                    </Text>
                )}
            </HStack>
            <TouchableOpacity
                onPress={() => {
                    navigation.navigate('AccontPage')
                }}
            >
                <HStack className="items-center w-full gap-2 mt-2">
                    {!showBalance ? (
                        <HStack className="items-center gap-2">
                            {!isAuthenticated ? (
                                <>
                                    <Text className="text-[--color-text-weak]">$0</Text>
                                    <Text className="ml-[4px] mr-[8px] text-[--color-text-weak]">
                                        (0%)
                                    </Text>
                                </>
                            ) : (
                                <HStack className="items-center ">
                                    <Text
                                        className={`leading-5 ${
                                            Number(currentAmount?.pnlTotal) < 0
                                                ? 'text-[--color-text-down]'
                                                : Number(currentAmount?.pnlTotal) > 0
                                                  ? 'text-[--color-text-up]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        {(Number(currentAmount?.pnlTotal) || 0) < 0
                                            ? '-$' + Math.abs(Number(currentAmount?.pnlTotal) || 0)
                                            : Number(currentAmount?.pnlTotal) > 0
                                              ? '+$' + (Number(currentAmount?.pnlTotal) || 0)
                                              : '$' + Number(currentAmount?.pnlTotal)}
                                    </Text>
                                    <Text
                                        className={`ml-[4px] mr-[8px]  ${
                                            Number(currentAmount?.pnlRate) < 0
                                                ? 'text-[--color-text-down]'
                                                : Number(currentAmount?.pnlRate) > 0
                                                  ? 'text-[--color-text-up]'
                                                  : 'text-[--color-text-weak]'
                                        }`}
                                    >
                                        ({(Number(currentAmount?.pnlRate) || 0) + '%'})
                                    </Text>
                                </HStack>
                            )}
                        </HStack>
                    ) : (
                        <Text className="text-[--color-text]  font-semibold">****</Text>
                    )}

                    <Text className="text-[--color-text] mt-[2px] text-[14px]">24H</Text>

                    <Icon size={20} className="text-[--color-text]" icon="&#xe657;" />
                </HStack>
            </TouchableOpacity>
            {/* 中间图标 */}
            <HStack className="justify-around w-1/2 gap-2 my-7 ">
                <TouchableOpacity
                    onPress={() => sendModuleOpen()}
                    className="flex-col items-center justify-center"
                >
                    <View className="w-[48px] h-[48px] mb-2 items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe611;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_button_text_send')}
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => receiveModuleOpen()}
                    className="flex-col items-center justify-center"
                >
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe666;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_column_tab_receive')}
                    </Text>
                </TouchableOpacity>
                {/* <TouchableOpacity
                    onPress={() => navigation.navigate('ShareModal', item)}
                    className="flex-col items-center justify-center"
                >
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe668;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_filter_title_history')}
                    </Text>
                </TouchableOpacity>
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe667;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_modal_btn_more')}
                    </Text>
                </VStack> */}
            </HStack>
            <View className="relative flex-1">
                <TabView
                    tabs={routes}
                    onChange={(index, tabName) => {
                        console.log(`当前选中了第 ${index} 个 tab: ${tabName}`)
                        setTabIndex(index)
                    }}
                />
                {tabIndex == 0 && (
                    <TouchableOpacity
                        className="absolute right-0 z-10 items-center justify-center w-10 h-10 top-2 "
                        onPress={() => {
                            setShowActionsheet(true)
                        }}
                    >
                        <Icon size={20} icon="&#xe620;" className="text-[--color-text]" />
                    </TouchableOpacity>
                )}
                {/* <TabViewTest tabs={[t('swaptrade_market_tab_tokens'), t('dela_stonks100')]}> */}
                {/* <TokenList /> */}
                {/* <Stonks100List classPosition="right" /> */}
                {/* <View className="flex-1">
                        <HStack className="items-center justify-between w-32 my-4">
                            <TouchableOpacity
                                className={`w-16 h-8 items-center justify-center rounded-md ${tokenOrAddress == '1' ? 'bg-[--color-background-primary100]' : ''}`}
                                onPress={() => setTokenOrAddress('1')}
                            >
                                <Text
                                    className={`${tokenOrAddress == '1' ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[14px] font-[500]`}
                                >
                                    代币
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                className={`w-16 h-8 items-center justify-center rounded-md ${tokenOrAddress == '2' ? 'bg-[--color-background-primary100]' : ''}`}
                                onPress={() => setTokenOrAddress('2')}
                            >
                                <Text
                                    className={`${tokenOrAddress == '2' ? 'text-[--color-text]' : 'text-[--color-text-subtle]'} text-[14px] font-[500]`}
                                >
                                    地址
                                </Text>
                            </TouchableOpacity>
                        </HStack>
                        {tokenOrAddress == '1' ? (
                            <TokenList
                                isVisibleChainSelector={isVisibleChainSelector}
                                dropdownSelectorOpen={dropdownSelectorOpen}
                                dropdownSelectorClose={dropdownSelectorClose}
                            />
                        ) : (
                            <AddressList />
                        )}
                    </View> */}
                {/* </TabViewTest> */}
            </View>
            {/* <Actionsheet
                isOpen={contractSearch}
                snapPoints={[80]}
                onClose={contractSearchHandleClose}
            >
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[16px] font-[500]">
                                {t('swaptrade_navigator_input_search_market')}
                            </Text>
                        </HStack>

                        <Separator />

                        <ContractSearchComponent
                            navigation={navigation}
                            close={contractSearchHandleClose}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet> */}
            <Actionsheet isOpen={showActionsheet} snapPoints={[80]} onClose={handleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[16px] font-[500]">
                                {t('swaptrade_navigator_input_search_market')}
                            </Text>
                        </HStack>

                        <Separator />

                        <SearchStonksList navigation={navigation} close={handleClose} />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
            <Actionsheet isOpen={receiveModule} snapPoints={[80]} onClose={receiveModuleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="flex-1">
                        <HStack className="items-center justify-between w-full">
                            <HStack className="items-center gap-3">
                                <Text className="text-[--color-text] text-[20px] font-[500]">
                                    {/* {ReceivingType ? '普通接收' : '快捷接收'} */}
                                    {t('commonall_column_tab_receive')}
                                </Text>
                                {/* <TouchableOpacity
                                    onPress={() => setReceivingType(!ReceivingType)}
                                    className="flex-row border border-[--color-text-subtle-weak] rounded-full p-2 border-solid items-center justify-between"
                                >
                                    <Icon
                                        size={16}
                                        className=" text-[--color-text]"
                                        icon="&#xe605;"
                                    />
                                    <Text className="text-[--color-text] text-[16px] font-[500]">
                                        {!ReceivingType ? '普通接收' : '快捷接收'}
                                    </Text>
                                </TouchableOpacity> */}
                            </HStack>
                            <TouchableOpacity onPress={() => receiveModuleClose()}>
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />
                        <ReceiveCommon navigation={navigation} close={receiveModuleClose} />
                    </View>
                </ActionsheetContent>
            </Actionsheet>

            <Actionsheet isOpen={sendModule} snapPoints={[80]} onClose={sendModuleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[--bg-color] border-0">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text] w-10 mb-4" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="flex-1">
                        <HStack className="items-center justify-between w-full">
                            <Text className="text-[--color-text] text-[20px] font-[500]">
                                {t('account_send')}
                            </Text>

                            <TouchableOpacity onPress={() => sendModuleClose()}>
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />
                        <SendModule
                            navigation={navigation}
                            isFocused={isFocused}
                            close={sendModuleClose}
                        />
                    </View>
                </ActionsheetContent>
            </Actionsheet>
        </View>
    )
}
