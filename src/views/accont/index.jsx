import { Text, TouchableOpacity, Image, View, Platform, StyleSheet } from 'react-native'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Recharge, Tips, Withdrawal } from '@/assets/icon'
import ModalAlert from '@/components/ModalAlert'
import { CartesianChart, Line, useChartPressState } from "victory-native";
import { Circle, Line as SkiaLine } from "@shopify/react-native-skia";
import Animated, { useAnimatedReaction, useSharedValue, runOnJS } from 'react-native-reanimated';
import { useSelector, useDispatch } from 'react-redux'
import Button from '@/components/Button'
export default function AccountPage() {
    const { theme } = useSelector((state) => state.user)
    const { state, isActive } = useChartPressState({ x: 0, y: { highTmp: 0 } });

    const [displayValue, setDisplayValue] = useState('165826.01');
    const [visible, setVisible] = useState(false)


    const DATA = useMemo(() => {
        return Array.from({ length: 31 }, (_, i) => ({
            day: i,
            highTmp: 40 + 30 * Math.random(),
        }));
    }, []);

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
                            {/* '--color-text-down' */}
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
                            // 去除网格线
                            lineColor: "transparent",
                            tickCount: 0,
                        }}
                        chartPressState={state}
                        frame={{
                            lineWidth: 0, // 去除边框线宽
                            strokeColor: "transparent", // 边框颜色透明
                        }}
                        domainPadding={5} // 设置内边距
                    >
                        {({ points }) => (
                            <>
                                <Line
                                    points={points.highTmp}
                                    color="#EB4B6D"
                                    strokeWidth={2}
                                    animate={{ type: "timing", duration: 300 }}
                                />

                                {/* 触摸时显示圆点 */}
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
                    <Button type="black" title="充值" borderRadius={8} icon={<Recharge fill={theme === 'dark' ? '#000' : '#fff'} />} fontColor="--bg-color" />
                </View>
                <View className="flex-1">
                    <Button type="black" title="提现" isOutline icon={<Withdrawal fill={theme === 'dark' ? '#fff' : '#000'} />} borderRadius={8} fontColor="--bg-color" />
                </View>
            </View>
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