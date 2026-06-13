import { useCallback, useMemo, useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'
import AppText from '@/components/AppText'

const clampIndex = (index, length) => Math.min(Math.max(index, 0), Math.max(length - 1, 0))

const FONT_SIZE_BY_DISTANCE = [18, 16, 14]

/**
 * 纯 JS 实现的单列滚轮，基于 ScrollView 的吸附滚动（所有项常驻渲染，不会留白）。
 *
 * 居中策略（解决安卓上选中值停在第一项、scrollTo 无效的问题）：
 * - 用 contentOffset 在「挂载时」直接把选中项定位到正中，安卓上比 scrollTo 可靠。
 * - 父级在「切换字段 / 选中值变化」时通过 key 重挂载本列，使每次都以正确偏移全新挂载。
 * - onLayout / onContentSizeChange 时再用 scrollTo 兜底一次（contentOffset 万一被忽略）。
 */
function WheelColumn({
    data,
    value,
    onChange,
    itemHeight,
    visibleCount,
    activeColor,
    inactiveColor,
}) {
    const scrollRef = useRef(null)
    const padCount = Math.floor(visibleCount / 2)

    const selectedIndex = useMemo(() => {
        const index = data.indexOf(value)
        return index >= 0 ? index : 0
    }, [data, value])

    const [centerIndex, setCenterIndex] = useState(selectedIndex)

    // 挂载时的初始偏移：让选中项正好落在两条线中间。
    const initialOffset = useMemo(
        () => ({ x: 0, y: selectedIndex * itemHeight }),
        [selectedIndex, itemHeight],
    )

    // contentOffset 万一被忽略时的兜底：layout 就绪后再定位一次。
    const settleAfterLayout = useCallback(() => {
        scrollRef.current?.scrollTo({ y: selectedIndex * itemHeight, animated: false })
    }, [selectedIndex, itemHeight])

    const handleScroll = useCallback(
        (event) => {
            const offsetY = event.nativeEvent.contentOffset.y
            const index = clampIndex(Math.round(offsetY / itemHeight), data.length)
            if (index !== centerIndex) setCenterIndex(index)
        },
        [centerIndex, data.length, itemHeight],
    )

    const handleMomentumEnd = useCallback(
        (event) => {
            const offsetY = event.nativeEvent.contentOffset.y
            const index = clampIndex(Math.round(offsetY / itemHeight), data.length)
            setCenterIndex(index)
            const nextValue = data[index]
            if (nextValue !== undefined && nextValue !== value) {
                onChange?.(nextValue)
            }
        },
        [data, itemHeight, onChange, value],
    )

    return (
        <ScrollView
            ref={scrollRef}
            style={{ height: itemHeight * visibleCount }}
            showsVerticalScrollIndicator={false}
            snapToInterval={itemHeight}
            decelerationRate="fast"
            scrollEventThrottle={16}
            contentOffset={initialOffset}
            onScroll={handleScroll}
            onMomentumScrollEnd={handleMomentumEnd}
            onLayout={settleAfterLayout}
            onContentSizeChange={settleAfterLayout}
            contentContainerStyle={{ paddingVertical: padCount * itemHeight }}
        >
            {data.map((item, index) => {
                const distance = Math.abs(index - centerIndex)
                const isActive = distance === 0
                const fontSize = FONT_SIZE_BY_DISTANCE[Math.min(distance, FONT_SIZE_BY_DISTANCE.length - 1)]
                return (
                    <View
                        key={`${item}-${index}`}
                        style={{
                            height: itemHeight,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <AppText
                            style={{
                                fontSize,
                                color: isActive ? activeColor : inactiveColor,
                            }}
                            fontFamily={isActive ? 'medium' : 'regular'}
                            useFontForAllLanguages
                        >
                            {item}
                        </AppText>
                    </View>
                )
            })}
        </ScrollView>
    )
}

/**
 * 年/月/日三列滚轮，中间为选中态并带上下分隔线。
 * 仅负责展示与滚动，业务校验由父组件处理。
 *
 * 每列的 key 含选中值，选中值变化时重挂载该列，由 WheelColumn 用 contentOffset 居中。
 */
export default function DateWheelPicker({
    columns,
    resyncKey = '',
    itemHeight = 44,
    visibleCount = 5,
    activeColor = '#000000',
    inactiveColor = '#d9d9d9',
    lineColor = '#eeeeee',
    columnGap = 12,
}) {
    const height = itemHeight * visibleCount

    return (
        <View style={{ height, flexDirection: 'row', gap: columnGap }}>
            {columns.map((column, index) => (
                // 安卓上 scrollTo 不可靠，改为「重挂载 + contentOffset」定位。
                // key 含选中值：切字段、改年月、滚动落定后值变化，都会重挂载并以正确偏移居中。
                // 用户滑动过程中值未变（仅在 momentum 结束后回调），故不会打断滑动。
                <View
                    key={`${column.key ?? index}|${resyncKey}|${column.value}`}
                    style={{ flex: 1 }}
                >
                    <WheelColumn
                        data={column.data}
                        value={column.value}
                        onChange={column.onChange}
                        itemHeight={itemHeight}
                        visibleCount={visibleCount}
                        activeColor={activeColor}
                        inactiveColor={inactiveColor}
                    />
                </View>
            ))}

            <View
                pointerEvents="none"
                style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: (height - itemHeight) / 2,
                    height: itemHeight,
                    borderTopWidth: 1,
                    borderBottomWidth: 1,
                    borderColor: lineColor,
                }}
            />
        </View>
    )
}
