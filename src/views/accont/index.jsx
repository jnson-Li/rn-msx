import {
    Text,
    TouchableOpacity,
    Image,
    View,
    ScrollView,
    StyleSheet,
    FlatList,
    Dimensions,
    Platform,
} from 'react-native'
import { useState, useEffect, useRef, useCallback, useMemo, use } from 'react'
import { useTranslation } from 'react-i18next'
import {
    Recharge,
    Tips,
    Withdrawal,
    MarginBalance,
    UnrealizedPnL,
    WalletBalance,
} from '@/assets/icon'
import ModalAlert from '@/components/ModalAlert'
import { useSelector, useDispatch } from 'react-redux'
import TabView from '@/components/TabView'
import Button from '@/components/Button'
import PortfolioScreen from './components/PortfolioScreen'
import TradeHistoryScreen from './components/TradeHistoryScreen'
import { stockMyAcctPos } from '@/api/us-trade'
import { getStockContractPositions } from '@/api/contract'
import { useTradingData } from '@/hooks/useTradingData'
import { useIsFocused } from '@react-navigation/native'
import AssetBalanceCard from './components/AssetBalanceCard'
import TopTabs from '@/components/Toptabs'
import { useRequireLogin } from '@/hooks/useRequireLogin.js'

const MarginBalanceCard = () => {
    const [balanceData, setBalanceData] = useState({
        walletBalance: '$0.00',
        marginBalance: '$0.00',
        unrealizedPnL: '$0.00',
    })
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    const fetchBalanceData = async () => {
        try {
            const res = await getStockContractPositions({ page: 1, pageSize: 100 })
            setBalanceData({
                walletBalance: res.data.balance,
                marginBalance: res.data.AcctBalance,
                unrealizedPnL: res.data.pnlTotal,
            })
        } catch (error) {
            console.error('Failed to fetch balance data:', error)
        }
    }

    useEffect(() => {
        if (!isFocused) return

        fetchBalanceData()
        const interval = setInterval(fetchBalanceData, 2000)

        return () => clearInterval(interval)
    }, [isFocused])

    const getTextColor = (value) => {
        if (value > 0) return 'text-[--color-text-up]'
        if (value < 0) return 'text-[--color-text-down]'
        return 'text-[--color-text]'
    }

    return (
        <View className="flex-row bg-[--bg-color] gap-3">
            <View className="flex-1 flex-col p-[12px] bg-[--color-background-primary50] rounded-[8px] gap-2">
                <WalletBalance />
                <Text className="text-[--color-text-weak] text-[12px] font-[400]">钱包余额</Text>
                <Text
                    className={`text-[--color-text] text-[16px] font-[600]`}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                >
                    {balanceData.walletBalance}
                </Text>
            </View>

            <View className="flex-1 flex-col p-[12px] bg-[--color-background-primary50] rounded-[8px] gap-2">
                <MarginBalance />
                <Text className="text-[--color-text-weak] text-[12px] font-[400]">
                    {t('stonks_margin_balance')}
                </Text>
                <Text
                    className={`text-[--color-text] text-[16px] font-[600]`}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                >
                    {balanceData.marginBalance}
                </Text>
            </View>

            <View className="flex-1 flex-col p-[12px] bg-[--color-background-primary50] rounded-[8px] gap-2">
                <UnrealizedPnL />
                <Text className="text-[--color-text-weak] text-[12px] font-[400]">
                    {t('stonks_unrealized_pnl')}
                </Text>
                <Text
                    className={`${getTextColor(balanceData.unrealizedPnL)} text-[16px] font-[600]`}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                >
                    {balanceData.unrealizedPnL}
                </Text>
            </View>
        </View>
    )
}

export default function AccountPage({ route, navigation }) {
    const { theme } = useSelector((state) => state.user)
    const [activeTab, setActiveTab] = useState(0)
    const [visible, setVisible] = useState(false)
    const [changeListState, setChangeListState] = useState(0) // 切换持仓

    const [currentMystockPosition, setCurrentMystockPosition] = useState([]) // 当前现货持仓
    const [currentMyPosition, setCurrentMyPosition] = useState([]) // 我的持仓

    const { requireLogin, isLoggedIn } = useRequireLogin()
    const { t } = useTranslation()
    const isFocused = useIsFocused()

    const tabs = useMemo(
        () => [
            {
                title: t('account_investment'),
                component: () => (
                    <PortfolioScreen
                        currentMyPosition={currentMyPosition}
                        currentMystockPosition={currentMystockPosition}
                        changeListState={changeListState}
                        setChangeListState={setChangeListState}
                    />
                ),
            },
            {
                title: t('account_history'),
                component: () => <TradeHistoryScreen />,
            },
        ],
        [activeTab, changeListState, setChangeListState, currentMyPosition, currentMystockPosition],
    )

    const topTab = useMemo(() => [t('account_investment'), t('account_history')], [t])

    // 数据来源
    useTradingData(currentMyPosition?.posList)

    const handleBalanceTips = useCallback(() => {
        setVisible(!visible)
    }, [visible])

    const myStockList = useCallback(() => {
        return stockMyAcctPos({ page: 1, pageSize: 100 }).then((res) => {
            setCurrentMystockPosition(res.data.items)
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
        <View className="flex-1 px-3">
            <ScrollView
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
                scrollEnabled={true}
            >
                <View
                    style={{
                        paddingBottom: 20,
                    }}
                >
                    {/* 资产余额 */}
                    <AssetBalanceCard
                        onTipsPress={handleBalanceTips}
                        onTodayEarningsPress={() => {}}
                    />
                    {/* 充值提现 */}
                    <View
                        className="flex-row items-center justify-between"
                        style={{ marginTop: 15, marginBottom: 28, gap: 20 }}
                    >
                        <View className="flex-1">
                            <Button
                                type="black"
                                title={
                                    isLoggedIn
                                        ? t('commonall_column_tab_receive')
                                        : `${t('commonall_modal_btn_log_in')}/${t('commonall_modal_btn_sign_in')}`
                                }
                                borderRadius={8}
                                icon={<Recharge fill={theme === 'dark' ? '#000' : '#fff'} />}
                                fontColor="--bg-color"
                                onPress={() =>
                                    requireLogin(() => {
                                        navigation.navigate('SelectAssetScreen', {
                                            type: 'receive',
                                        })
                                    })
                                }
                            />
                        </View>
                        <View className="flex-1">
                            <Button
                                type="black"
                                title={
                                    isLoggedIn
                                        ? t('commonall_button_text_send')
                                        : `${t('commonall_modal_btn_log_in')}/${t('commonall_modal_btn_sign_in')}`
                                }
                                isOutline
                                icon={<Withdrawal fill={theme === 'dark' ? '#fff' : '#000'} />}
                                borderRadius={8}
                                fontColor="--bg-color"
                                onPress={() =>
                                    requireLogin(() => {
                                        navigation.navigate('SelectAssetScreen', { type: 'send' })
                                    })
                                }
                            />
                        </View>
                    </View>

                    {/* 保证金 */}
                    <MarginBalanceCard />
                </View>

                {/* TabView  */}
                <View className="flex-1">
                    {/* <TabView tabs={tabs} border="partial" initialTab={activeTab} onChange={setActiveTab} /> */}
                    <TopTabs
                        tabs={topTab}
                        border="partial"
                        initial={activeTab}
                        onChange={setActiveTab}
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
                containerStyle={{ borderRadius: 20 }}
            >
                <View className="px-6" style={{ paddingTop: 32 }}>
                    <View className="flex-col" style={{ gap: 24 }}>
                        <View className="flex-row items-center justify-center">
                            <Text className="text-[--color-text] text-[18px] font-[500] leading-[18px]">
                                {t('stonks_stock_account_balance')}
                            </Text>
                        </View>
                        <View className="flex-row">
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">
                                {t('account_asset_platform_description')}
                            </Text>
                        </View>
                        <TouchableOpacity
                            className="flex-row justify-center border-[--color-background-primary100] border-t"
                            onPress={handleBalanceTips}
                        >
                            <Text
                                className=" text-[--color-text] text-[16px] font-[500] leading-[17px]"
                                style={{ padding: 15 }}
                            >
                                {t('account_asset_ok')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ModalAlert>
        </View>
    )
}

const styles = StyleSheet.create({
    dotted: {
        height: 1,
        marginTop: 2,
        borderBottomWidth: 1,
        borderBottomColor: '#383838',
        borderStyle: 'dashed',
    },
})
