import { Text, View, ScrollView, Pressable } from 'react-native'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import ModalAlert from '@/components/ModalAlert'
import {
    RechargeRecordIcon,
    WithdrawalRecordIcon,
    TransferRecordIcon,
    HistoryIcon2,
    GlobalRemitIcon,
} from '@/assets/icon'
import { useSelector, useDispatch } from 'react-redux'
import { setShowBalance } from '@/store/slices/userslices'
import { truncateDecimalTrimZero } from '@/utils/utils'
import PortfolioScreen from './components/PortfolioScreen'
import TradeHistoryScreen from './components/TradeHistoryScreen'
import { stockMyAcctPos, stockMySpotPos } from '@/api/us-trade'
import { getStockContractPositions } from '@/api/contract'
import { useTradingData } from '@/hooks/useTradingData'
import { useFocusEffect, useIsFocused } from '@react-navigation/native'
import AssetBalanceCard from './components/AssetBalanceCard'
import TopTabs from '@/components/Toptabs'
// import { useWalletH5Access } from '@/hooks/useWalletH5Access'
import { getTransferInfo, xcardRechargeRate } from '@/api/xcard'
import { getUserType } from '@/api/auth'
import CardBindingPop from './components/CardBindingPop'
import NotYetOpen from '@/components/NotYetOpen'
import { proportStyles } from '@/styles/proportStyles'

const MarginBalanceCard = ({ showBalance }) => {
    // const [balanceData, setBalanceData] = useState({
    //     walletBalance: '$0.00',
    //     marginBalance: '$0.00',
    //     unrealizedPnL: '$0.00',
    // })
    const [transferInfo, setTransferInfo] = useState({})
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    // 获取划转信息
    useEffect(() => {
        getTransferInfo()
            .then((res) => {
                console.log('res.data>>>>>>>>>>>>', res.data)
                setTransferInfo(res.data)
            })
            .catch((err) => {
                console.log('获取划转信息失败', err)
            })
    }, [isFocused])

    const getTextColor = (value) => {
        if (value > 0) return 'text-[--color-text-up]'
        if (value < 0) return 'text-[--color-text-down]'
        return 'text-[--color-text]'
    }

    return (
        <View className="flex-col" style={proportStyles.gap16}>
            <View className="flex-row justify-between">
                <Text
                    className="text-[--color-text] font-[600] leading-normal"
                    style={proportStyles.fontSize17}
                >
                    {t('account_asset_account_distribution')}
                </Text>
                {/* <Pressable>
                    <Icon size={20} className="text-[--color-text-subtle]" icon="&#xe6cd;" />
                </Pressable> */}
            </View>
            <View className="flex-row bg-[--bg-color] gap-3">
                <View
                    className="flex-1 flex-col bg-[--background-color-bg-rh]"
                    style={[proportStyles.p12, proportStyles.br8]}
                >
                    <Text
                        className="text-[--color-text-subtle] font-[400] leading-normal"
                        style={proportStyles.fontSize12}
                    >
                        {t('xcard_funding_account')}
                    </Text>
                    <Text
                        className={`text-[--color-text] font-[500] leading-normal`}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        style={proportStyles.fontSize22}
                    >
                        {showBalance
                            ? '***'
                            : '$' + Number.isFinite(Number(transferInfo?.fundAcctBal))
                              ? truncateDecimalTrimZero(Number(transferInfo.fundAcctBal), 2)
                              : '--'}
                    </Text>
                </View>

                <View
                    className="flex-1 flex-col bg-[--background-color-bg-rh]"
                    style={[proportStyles.p12, proportStyles.br8]}
                >
                    <Text
                        className="text-[--color-text-subtle] font-[400] leading-normal"
                        style={proportStyles.fontSize12}
                    >
                        {t('account_asset_trading_account')}
                    </Text>
                    <Text
                        className={`text-[--color-text] font-[500] leading-normal`}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.5}
                        style={proportStyles.fontSize22}
                    >
                        {showBalance
                            ? '***'
                            : '$' + Number.isFinite(Number(transferInfo?.tradeAcctBal))
                              ? truncateDecimalTrimZero(Number(transferInfo.tradeAcctBal), 2)
                              : '--'}
                    </Text>
                </View>
            </View>
        </View>
    )
}

export default function AccountPage({ route, navigation }) {
    const { theme } = useSelector((state) => state.user)
    const [activeTab, setActiveTab] = useState(0)
    const [visible, setVisible] = useState(false)
    const [changeListState, setChangeListState] = useState(0) // 切换持仓
    const userInfo = useSelector((state) => state.user.userInfo)
    const showBalance = useSelector((state) => state.user.showBalance)
    const dispatch = useDispatch()

    const isUserRechageRef = useRef(null)
    // 当前用户来源
    const [userType, setUserType] = useState(null)
    const [notYetOpenSheet, setNotYetOpenSheet] = useState({ visible: false, presentKey: 0 })
    const [bindCardPopVisible, setBindCardPopVisible] = useState(false)
    const [bindCardPresentKey, setBindCardPresentKey] = useState(0)

    const [currentMystockPosition, setCurrentMystockPosition] = useState([]) // 当前现货持仓
    const [currentMyPosition, setCurrentMyPosition] = useState([]) // 我的持仓

    const [bindcardcontent, setBindcardcontent] = useState('xcard_bind_card_before_recharge')
    // const { navigateToWalletH5 } = useWalletH5Access()
    const { t } = useTranslation()
    const isFocused = useIsFocused()

    useEffect(() => {
        getUserType({ email: userInfo?.email })
            .then((res) => {
                console.log('[ getUserType ] >', res)
                setUserType(res.data?.userType) //res.data?.userType
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
        xcardRechargeRate().then((res) => {
            isUserRechageRef.current = res.data?.hasBindCard
        })
    }, [isFocused, userInfo?.email])

    const topTab = useMemo(() => [t('account_investment')], [t]) // t('account_history')

    // 数据来源
    useTradingData(currentMyPosition?.posList)

    const handleBalanceTips = () => {
        dispatch(setShowBalance(!showBalance))
    }

    const myStockList = useCallback(() => {
        return stockMySpotPos({ page: 1, pageSize: 100 }).then((res) => {
            const filtered = (Array.isArray(res?.data?.items) ? res.data.items : []).filter(
                (item) => item?.symbol?.toUpperCase() !== 'USDT',
            )
            setCurrentMystockPosition(filtered)
            return res
        })
    }, [])

    const myPositionList = useCallback(() => {
        return getStockContractPositions({ page: 1, pageSize: 100 }).then((res) => {
            const positionData = {
                AcctBalance: res?.data.AcctBalance,
                balance: res?.data.balance,
                pnlTotal: res?.data.pnlTotal,
                posList: res?.data.posList || [],
            }
            setCurrentMyPosition(positionData)
            // console.log('positionData', positionData);

            // currentMyPositionRef.current = positionData // 更新当前持仓
            return res
        })
    }, [])

    useEffect(() => {
        if (!isFocused) return

        let pollFunction
        let time

        if (changeListState == 0) {
            pollFunction = myStockList //myPositionList;
            time = 8000
            // pollFunction = () => { }
        } else if (changeListState == 1) {
            pollFunction = myPositionList
            time = 4000
        } else {
            return // 其他 tab 不轮询
        }

        // 立即执行一次
        pollFunction()

        const interval = setInterval(pollFunction, time)

        return () => clearInterval(interval)
    }, [changeListState, isFocused])

    return (
        <View className="flex-1" style={proportStyles.ph20}>
            <ScrollView
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={proportStyles.pb20}
                scrollEnabled={true}
            >
                <View>
                    {/* 资产余额 */}
                    <AssetBalanceCard
                        onTipsPress={handleBalanceTips}
                        onTodayEarningsPress={() => {}}
                    />
                    {/* 充值提现 */}
                    <View
                        className="flex-row items-center justify-between"
                        style={[proportStyles.ph12, proportStyles.mt28, proportStyles.mb28]}
                    >
                        <Pressable
                            onPress={() => {
                                // 确保用户来源已获取
                                if (!userType) return
                                console.log('[ userType ] >', userType)
                                // 判断当前用户来源 1:老用户 2:xcard用户
                                if (userType && userType === 1) {
                                    navigation.navigate('SelectAssetScreen', {
                                        type: 'receive',
                                    })
                                    return
                                }

                                if (isUserRechageRef.current === null) {
                                    return
                                }
                                // console.log('isUserRechageRef.current', isUserRechageRef.current)
                                if (isUserRechageRef.current) {
                                    navigation.navigate('SelectAssetScreen', {
                                        type: 'receive',
                                    })
                                } else {
                                    setBindcardcontent('xcard_bind_card_before_recharge')
                                    setBindCardPresentKey((k) => k + 1)
                                    setBindCardPopVisible(true)
                                }
                            }}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <RechargeRecordIcon width={24} height={24} fill="#000000" />
                            </View>
                            <Text
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('ipo_subscribe_deposit')}
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => {
                                navigation.navigate('SelectAssetScreen', { type: 'send' })
                            }}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <WithdrawalRecordIcon width={24} height={24} fill="#000000" />
                            </View>
                            <Text
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('account_asset_withdraw')}
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => {
                                // if (!userType) return
                                console.log('[ userType ] >', userType)
                                if (userType && userType === 1) {
                                    setNotYetOpenSheet((s) => ({
                                        visible: true,
                                        presentKey: s.presentKey + 1,
                                    }))
                                    return
                                }
                                navigation.navigate('Transfer')
                            }}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <TransferRecordIcon width={24} height={24} fill="#000000" />
                            </View>
                            <Text
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('account_asset_transfer')}
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => {}}
                            className="flex-col items-center"
                            style={proportStyles.gap4}
                        >
                            <View
                                className="flex justify-center items-center bg-[--color-text-green]"
                                style={[proportStyles.wh44, proportStyles.br16]}
                            >
                                <HistoryIcon2 width={24} height={24} fill="#000000" />
                            </View>
                            <Text
                                className="text-[--color-text] font-[400] leading-normal text-center"
                                style={proportStyles.fs12}
                            >
                                {t('search_history')}
                            </Text>
                        </Pressable>
                        {/* 全球速汇暂时不加 */}
                        {/* <TouchableOpacity
                            onPress={() => {
                                if (!userType) return
                                // 判断当前用户来源 1:老用户 2:xcard用户
                                if (userType && userType === 1) {
                                    navigation.navigate('GlobalTransfer')
                                    return
                                }
                                if (isUserRechageRef.current === null) {
                                    return
                                }
                                // console.log('isUserRechageRef.current', isUserRechageRef.current)
                                if (isUserRechageRef.current) {
                                    navigation.navigate('GlobalTransfer')
                                } else {
                                    setBindcardcontent('xcard_bind_card_before_transfer')
                                    setBindCardPresentKey((k) => k + 1)
                                    setBindCardPopVisible(true)
                                }
                            }}
                            className="flex-col items-center gap-[4px]"
                        >
                            <View className="flex justify-center items-center bg-[--color-text-green] w-[44px] h-[44px] rounded-[16px]">
                                <GlobalRemitIcon width={24} height={24} fill="#000000" />
                            </View>
                            <Text className="text-[--color-text] text-[12px] font-[400] leading-normal text-center">
                                {t('xcard_transfer')}
                            </Text>
                        </TouchableOpacity> */}
                    </View>

                    {/* 保证金 */}
                    <MarginBalanceCard showBalance={showBalance} />
                </View>
                {/* 横线 */}
                <View
                    className="h-[1px] bg-[--color-border-line]"
                    style={[proportStyles.mv20, { marginHorizontal: -20 }]}
                />
                {/* TabView  */}
                <View className="flex-1">
                    {/* <TabView tabs={tabs} border="partial" initialTab={activeTab} onChange={setActiveTab} /> */}
                    <TopTabs
                        tabs={topTab}
                        // border="partial"
                        initial={activeTab}
                        onChange={setActiveTab}
                        underLine={false}
                        paddingBottom={1}
                    >
                        <View className="flex-1">
                            <PortfolioScreen
                                currentMyPosition={currentMyPosition}
                                currentMystockPosition={currentMystockPosition}
                                changeListState={changeListState}
                                setChangeListState={setChangeListState}
                            />
                        </View>
                        <View className="flex-1">
                            <TradeHistoryScreen />
                        </View>
                    </TopTabs>
                </View>
            </ScrollView>

            {/* 模态框 */}
            <ModalAlert
                visible={visible}
                onClose={handleBalanceTips}
                containerStyle={proportStyles.br20}
            >
                <View style={[proportStyles.ph24, proportStyles.pt32]}>
                    <View className="flex-col" style={proportStyles.gap24}>
                        <View className="flex-row items-center justify-center">
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={[proportStyles.fs18, proportStyles.lh18]}
                            >
                                {t('stonks_stock_account_balance')}
                            </Text>
                        </View>
                        <View className="flex-row">
                            <Text
                                className="text-[--color-text] font-[400]"
                                style={[proportStyles.fs14, proportStyles.lh20]}
                            >
                                {t('account_asset_platform_description')}
                            </Text>
                        </View>
                        <Pressable
                            className="flex-row justify-center border-[--color-background-primary100] border-t"
                            onPress={handleBalanceTips}
                        >
                            <Text
                                className="text-[--color-text] font-[500]"
                                style={[proportStyles.fs16, proportStyles.lh17, proportStyles.p15]}
                            >
                                {t('account_asset_ok')}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </ModalAlert>
            <CardBindingPop
                open={bindCardPopVisible}
                presentKey={bindCardPresentKey}
                onClose={() => setBindCardPopVisible(false)}
                onConfirm={() => {
                    setBindCardPopVisible(false)
                    navigation.navigate('BottomTabs', { screen: 'Wallet' })
                }}
                content={t(bindcardcontent)}
            />
            <NotYetOpen
                open={notYetOpenSheet.visible}
                presentKey={notYetOpenSheet.presentKey}
                onClose={() => setNotYetOpenSheet((s) => ({ ...s, visible: false }))}
            />
        </View>
    )
}
