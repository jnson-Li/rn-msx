import { Text, TouchableOpacity, Image, View, ScrollView, StyleSheet, FlatList, Dimensions } from 'react-native'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Recharge, Tips, Withdrawal, MarginBalance, UnrealizedPnL, WalletBalance } from '@/assets/icon'
import ModalAlert from '@/components/ModalAlert'
import { CartesianChart, Line, useChartPressState } from "victory-native";
import { Circle, Line as SkiaLine } from "@shopify/react-native-skia";
import Animated, { useAnimatedReaction, useSharedValue, runOnJS } from 'react-native-reanimated';
import { useSelector, useDispatch } from 'react-redux'
import TabView from "@/components/TabView";
import Button from '@/components/Button'
import PortfolioScreen from './components/PortfolioScreen'
import TradeHistoryScreen from './components/TradeHistoryScreen'

export default function AccountPage({ route, navigation }) {
    const { theme } = useSelector((state) => state.user)
    const { state, isActive } = useChartPressState({ x: 0, y: { highTmp: 0 } });
    const [activeTab, setActiveTab] = useState(0)
    const [displayValue, setDisplayValue] = useState('165826.01');
    const [visible, setVisible] = useState(false)

    const DATA = useMemo(() => {
        return Array.from({ length: 31 }, (_, i) => ({
            day: i,
            highTmp: 40 + 30 * Math.random(),
        }));
    }, []);

    const tabs = useMemo(() => [
        {
            title: '投资组合',
            component: () => (
                <PortfolioScreen />
            ),
        },
        {
            title: '交易历史',
            component: () => (
                <TradeHistoryScreen />
            ),
        },
    ], [activeTab])

    const handleBalanceTips = useCallback(() => {
        setVisible(!visible)
    }, [visible])

    useAnimatedReaction(
        () => state.y.highTmp.value.value,
        (currentValue) => {
            if (isActive) {
                runOnJS(setDisplayValue)(currentValue.toFixed(2));
            } else {
                runOnJS(setDisplayValue)('165826.01');
            }
        },
        [isActive]
    );

    return (
        <View className="flex-1 px-3">
            <ScrollView
                showsVerticalScrollIndicator={false}
                scrollEventThrottle={16}
                overScrollMode="auto"
                nestedScrollEnabled={true}
            // contentContainerStyle={{
            //     flexGrow: 1,
            //     paddingBottom: 20,
            // }}
            >

                {/* 资产余额 */}
                <View className="flex-row " style={{ marginTop: 24, gap: 4 }}>
                    <View className="flex-col flex-1" style={{ gap: 8, height: 100 }}>
                        <View className="flex-row items-end gap-[4px]">
                            <Text className="text-[--color-text-weak] font-[400] text-[14px] leading-[14px]">资产余额</Text>
                            <TouchableOpacity onPress={handleBalanceTips} hitSlop={10}>
                                <Tips />
                            </TouchableOpacity>
                        </View>
                        <View className="flex-row items-center" style={{ heigth: 32 }}>
                            <Text className="text-[--color-text] font-[700] text-[32px]" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                                ${displayValue}
                            </Text>
                        </View>
                        <View className="flex-row items-center" style={{ gap: 4 }}>
                            <TouchableOpacity onPress={() => { }}>
                                <Text className="text-[--color-text] font-[400] text-[14px]">今日收益</Text>
                                <View style={[styles.dotted]} />
                            </TouchableOpacity>
                            <View>
                                <Text
                                    className={`text-['--color-text-up'}] text-[14px]`}
                                >
                                    -$12.10 (-1.18%)
                                </Text>
                            </View>
                        </View>
                    </View>
                    <View className="flex-1" style={{}}>
                        <CartesianChart data={DATA} xKey="day" yKeys={["highTmp"]}
                            axisOptions={{
                                lineColor: "transparent",
                                tickCount: 0,
                            }}
                            chartPressState={state}
                            frame={{
                                lineWidth: 0,
                                strokeColor: "transparent",
                            }}
                            domainPadding={5}
                        >
                            {({ points }) => (
                                <>
                                    <Line
                                        points={points.highTmp}
                                        color="#EB4B6D"
                                        strokeWidth={2}
                                        animate={{ type: "timing", duration: 300 }}
                                    />
                                    {isActive && (
                                        <Circle
                                            cx={state.x.position}
                                            cy={state.y.highTmp.position}
                                            r={3}
                                            color="#EB4B6D"
                                            opacity={0.8}
                                        />
                                    )}
                                </>
                            )}
                        </CartesianChart>
                    </View>
                </View>

                {/* 充值提现 */}
                <View className="flex-row items-center justify-between" style={{ marginTop: 20, marginBottom: 28, gap: 20 }}>
                    <View className="flex-1">
                        <Button type="black" title="充值" borderRadius={8} icon={<Recharge fill={theme === 'dark' ? '#000' : '#fff'} />} fontColor="--bg-color" onPress={() => navigation.navigate('SelectAssetScreen', { type: 'receive' })} />
                    </View>
                    <View className="flex-1">
                        <Button type="black" title="提现" isOutline icon={<Withdrawal fill={theme === 'dark' ? '#fff' : '#000'} />} borderRadius={8} fontColor="--bg-color" onPress={() => navigation.navigate('SelectAssetScreen', { type: 'send' })} />
                    </View>
                </View>

                {/* 保证金 */}
                <View className="flex-row mb-[28px] bg-[--bg-color] gap-3">
                    <View className="flex-1 flex-col p-[12px] bg-[--color-background-primary50] rounded-[8px] gap-2">
                        <WalletBalance />
                        <Text className="text-[--color-text-weak] text-[12px] font-[400]">钱包余额</Text>
                        <Text className="text-[--color-text] text-[16px] font-[600]" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$133.19</Text>
                    </View>
                    <View className="flex-1 flex-col p-[12px] bg-[--color-background-primary50] rounded-[8px] gap-2">
                        <MarginBalance />
                        <Text className="text-[--color-text-weak] text-[12px] font-[400]">保证金余额</Text>
                        <Text className="text-[--color-text] text-[16px] font-[600]" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$133.19</Text>
                    </View>
                    <View className="flex-1 flex-col p-[12px] bg-[--color-background-primary50] rounded-[8px] gap-2">
                        <UnrealizedPnL />
                        <Text className="text-[--color-text-weak] text-[12px] font-[400]">未结盈亏</Text>
                        <Text className="text-[--color-text] text-[16px] font-[600]" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>$133.19</Text>
                    </View>
                </View>

                {/* TabView  */}
                <View style={{ height: 550 }}>
                    <TabView tabs={tabs} border="partial" initialTab={activeTab} onChange={setActiveTab} />
                </View>
            </ScrollView>

            {/* 模态框 */}
            <ModalAlert visible={visible} onClose={handleBalanceTips} containerStyle={{ borderRadius: 20 }}>
                <View className="px-6" style={{ paddingTop: 32 }}>
                    <View className="flex-col" style={{ gap: 24 }}>
                        <View className="flex-row items-center justify-center">
                            <Text className="text-[--color-text] text-[18px] font-[500] leading-[17px]">资产余额</Text>
                        </View>
                        <View className="flex-row">
                            <Text className="text-[--color-text] text-[14px] font-[400] leading-[20px]">平台资产，可用于RWA现货交易，RWA合约交易，以及币币合约交易</Text>
                        </View>
                        <TouchableOpacity className="flex-row justify-center border-[--color-background-primary100] border-t" onPress={handleBalanceTips}>
                            <Text className=" text-[--color-text] text-[16px] font-[500] leading-[17px]" style={{ padding: 15 }}>好的</Text>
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