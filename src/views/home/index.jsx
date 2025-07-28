import {
    Text,
    View,
    TouchableWithoutFeedback,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    Dimensions,
} from 'react-native'
import { Image } from 'expo-image'
import useCopyText from '@/hooks/useCopyText'

import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useEffect, useState, useRef, useContext } from 'react'
import { HStack, VStack } from '@/components/ui'
import { useSelector, useDispatch } from 'react-redux'
import Icon from '@/components/Icon'
import logo from '@/assets/images/other-logo.png'
import logoDark from '@/assets/images/other-logo-dark.png'
import { queryUsStocksList, stockMyAcctPos } from '@/api/us-trade'
import TokenList from '@/views/home/components/TokenList'
import TopTabs from '@/components/Toptabs'
import AddressList from '@/components/AddressList'
import { useNavigation } from '@react-navigation/core'
import BottomCard from '@/components/BottomCard'
import Separator from '../../components/Separator'
import SearchStonksList from './components/SearchStonksList'
import Stonks100List from '@/views/home/components/Stonks100List'
import { AlertContext } from '@/layout/AlertContext'
import { getDepositAddress } from '@/api/us-trade.js'
import { Spinner } from '@/components/ui/spinner'
import AsyncStorage from '@react-native-async-storage/async-storage'
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window')
import { setMyAcctPosList, setStonk100ListStore, setCurrentAmount } from '@/store/slices/homeslices'
import ReceiveCommon from './components/ReceiveCommon'
import ReceiveQuick from './components/ReceiveQuick'
import SendModule from './components/SendModule'
import {
    Actionsheet,
    ActionsheetContent,
    ActionsheetItem,
    ActionsheetItemText,
    ActionsheetDragIndicator,
    ActionsheetDragIndicatorWrapper,
    ActionsheetBackdrop,
} from '@/components/ui/actionsheet'

export default function HomePage() {
    const dispatch = useDispatch()
    const { showAlert } = useContext(AlertContext)
    const { myAcctPosList, currentAmount } = useSelector((state) => state.home)
    const { stonkList } = useSelector((state) => state.home)

    const { t, i18n } = useTranslation()
    const insets = useSafeAreaInsets()
    const navigation = useNavigation()
    const theme = useSelector((state) => state.user.theme)
    const [isAuthenticated, setisAuthenticated] = useState(true)
    const [copiedText, setCopiedText] = useState('STONKS100')
    const [addressConfigInfo, setAddressConfigInfo] = useState({ evm_address: '', sol_address: '' })
    const [showActionsheet, setShowActionsheet] = useState(false)
    const handleClose = () => setShowActionsheet(false)
    const [sendModule, setSendModule] = useState(false)
    const bottomCardRef = useRef(null)
    const receiveModuleRef = useRef(null)
    const sendModuleRef = useRef(null)
    const handlePressOpen = () => {
        bottomCardRef.current?.open()
    }
    const handlePressclose = () => {
        bottomCardRef.current?.close()
    }
    // console.log('[ currentAmount ] >', currentAmount)
    useEffect(() => {
        getStockMyAcctPos()
        if (stonkList.length === 0) {
            getData()
        }
        // 获取所有键值对
        // AsyncStorage.getAllKeys().then((keys) => {
        //     AsyncStorage.multiGet(keys).then((stores) => {
        //         console.log('Storage Contents:', stores)
        //     })
        // })
    }, [])

    useEffect(() => {
        getAddress()
    }, [sendModule])
    const getAddress = async () => {
        try {
            const res = await getDepositAddress()
            if (res.extra.code == 0) {
                setAddressConfigInfo({
                    evm_address: res.data.evm_address,
                    sol_address: res.data.sol_address,
                })
            } else {
                showAlert(res.extra.msg, { type: 'error' })
            }
        } catch (error) {
            // message.error('获取地址失败，请稍后重试')
        }
    }

    const getStockMyAcctPos = async () => {
        const res = await stockMyAcctPos({
            symbol: '',
            userId: 1,
        })
        console.log('[ 我的持仓首页 ] >', res.data.items)

        if (res.extra.code == 0) {
            dispatch(setMyAcctPosList(res.data.items))
            dispatch(
                setCurrentAmount({
                    nowAmtTotal: res.data.nowAmtTotal,
                    pnlRate: res.data.pnlRate,
                    pnlTotal: res.data.pnlTotal,
                }),
            )
        }
    }
    const getData = () => {
        queryUsStocksList({ page: 1, pageSize: 10 })
            .then((res) => {
                console.log('Stonks100Listhome', res.data.data)
                dispatch(setStonk100ListStore(res.data.data))
            })
            .catch((err) => {
                console.log('Stonks100ListError', err)
            })
    }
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
                <Text className="text-[--color-text] text-[14px]">钱包A - {copiedText}</Text>
                <Icon size={22} className=" text-[--color-text]" icon="&#xe62a;" />
                <TouchableOpacity
                    onPress={() => {
                        // copyToClipboard()
                        console.log('[ 111 ] >', 111)
                    }}
                >
                    <Icon size={18} className=" text-[--color-text]" icon="&#xe624;" />
                </TouchableOpacity>
            </HStack>
            <HStack className="w-full my-2">
                <Text className="text-[--color-text] text-[32px] font-semibold">
                    {'$' + (myAcctPosList[0]?.balance || currentAmount?.nowAmtTotal || 0)}
                </Text>
            </HStack>
            <HStack className="w-full gap-2 mt-2">
                <HStack className="items-center gap-1">
                    {isAuthenticated ? (
                        <>
                            <Text className="text-[--color-text-weak]">$0</Text>
                            <Text className="ml-[4px] mr-[8px] text-[--color-text-weak]">(0%)</Text>
                        </>
                    ) : (
                        <>
                            <Text
                                className={`${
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
                                className={`ml-[4px] mr-[8px] ${
                                    Number(currentAmount?.pnlRate) < 0
                                        ? 'text-[--color-text-down]'
                                        : Number(currentAmount?.pnlRate) > 0
                                          ? 'text-[--color-text-up]'
                                          : 'text-[--color-text-weak]'
                                }`}
                            >
                                ({(Number(currentAmount?.pnlRate) || 0) + '%'})
                            </Text>
                        </>
                    )}
                </HStack>
                <Text className="text-[--color-text] text-[14px]">24H</Text>
            </HStack>
            {/* 中间图标 */}
            <HStack className="justify-around w-full gap-2 my-7 ">
                <TouchableOpacity
                    onPress={() => sendModuleRef.current?.open()}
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
                    onPress={() => receiveModuleRef.current?.open()}
                    className="flex-col items-center justify-center"
                >
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe666;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_column_tab_receive')}
                    </Text>
                </TouchableOpacity>
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe668;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_filter_title_history')}
                    </Text>
                </VStack>
                <VStack className="items-center justify-center">
                    <View className="w-[48px] h-[48px] mb-2  items-center justify-center rounded-2xl bg-[--color-background-primary100]">
                        <Icon size={20} className="text-[--color-text]" icon="&#xe667;" />
                    </View>
                    <Text className="text-[--color-text]  text-[12px]">
                        {t('commonall_modal_btn_more')}
                    </Text>
                </VStack>
            </HStack>
            <View className="relative flex-1">
                <TouchableOpacity
                    className="absolute right-0 z-10 w-10 h-10 rounded-full top-3"
                    onPress={() => {
                        setShowActionsheet(true)
                    }}
                >
                    <Icon size={20} icon="&#xe620;" className="text-[--color-text]" />
                </TouchableOpacity>
                <TopTabs tabs={[t('swaptrade_market_tab_tokens'), t('dela_stonks100')]}>
                    <TokenList />
                    <Stonks100List classPosition="right" />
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
                </TopTabs>
            </View>
            <BottomCard ref={bottomCardRef} snapPoints={['93%']}>
                <View className="w-full" style={{ height: SCREEN_HEIGHT - 145 }}>
                    <HStack className="items-center justify-between w-full px-4">
                        <Text className="text-[--color-text] text-[16px] font-[500]">
                            搜索币种名称、合约地址
                        </Text>
                        <TouchableOpacity onPress={() => handlePressclose()}>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                        </TouchableOpacity>
                    </HStack>
                    <Separator />

                    <SearchStonksList />
                </View>
            </BottomCard>
            <Actionsheet isOpen={showActionsheet} snapPoints={[80]} onClose={handleClose}>
                <ActionsheetBackdrop className="bg-[#444]" />
                <ActionsheetContent className="bg-[#fff]">
                    <ActionsheetDragIndicatorWrapper>
                        <ActionsheetDragIndicator className="bg-[--color-text]" />
                    </ActionsheetDragIndicatorWrapper>
                    <View className="w-full">
                        <HStack className="items-center justify-between w-full px-4">
                            <Text className="text-[--color-text] text-[16px] font-[500]">
                                搜索币种名称、合约地址
                            </Text>
                            <TouchableOpacity onPress={() => handlePressclose()}>
                                <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                            </TouchableOpacity>
                        </HStack>
                        <Separator />

                        <SearchStonksList navigation={navigation} />
                    </View>
                </ActionsheetContent>
            </Actionsheet>

            <BottomCard ref={receiveModuleRef} snapPoints={['80%']}>
                <View className="w-full">
                    <HStack className="items-center justify-between w-full px-4">
                        <HStack className="items-center gap-3">
                            <Text className="text-[--color-text] text-[20px] font-[500]">
                                {!sendModule ? '普通接收' : '快捷接收'}
                            </Text>
                            <TouchableOpacity
                                onPress={() => setSendModule(!sendModule)}
                                className="flex-row border border-[--color-text-subtle-weak] rounded-full p-2 border-solid items-center justify-between"
                            >
                                <Icon size={16} className=" text-[--color-text]" icon="&#xe605;" />
                                <Text className="text-[--color-text] text-[16px] font-[500]">
                                    {sendModule ? '普通接收' : '快捷接收'}
                                </Text>
                            </TouchableOpacity>
                        </HStack>
                        <TouchableOpacity onPress={() => receiveModuleRef.current?.close()}>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                        </TouchableOpacity>
                    </HStack>
                    <Separator />
                    {!sendModule ? <ReceiveCommon /> : <ReceiveQuick />}
                </View>
            </BottomCard>
            <BottomCard ref={sendModuleRef} snapPoints={['80%']}>
                <View className="w-full">
                    <HStack className="items-center justify-between w-full px-4">
                        <Text className="text-[--color-text] text-[20px] font-[500]">发送 </Text>

                        <TouchableOpacity onPress={() => sendModuleRef.current?.close()}>
                            <Icon size={20} className=" text-[--color-text]" icon="&#xe63e;" />
                        </TouchableOpacity>
                    </HStack>
                    <Separator />
                    <SendModule />
                </View>
            </BottomCard>
        </View>
    )
}
