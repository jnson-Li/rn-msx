import { useMemo } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { TNodeRenderer, useContentWidth, useRendererProps } from 'react-native-render-html'
import { proportionalFontScale, proportionalScale } from '@/utils/size-matters'
import { buildColumnWidths, buildGrid, collectRows } from '@/utils/articleTableLayout'

// react-native-render-html 6.x 没有表格布局引擎，内置的「表格支持」只有三条 UA 样式：
// tr 是 flex 行，td/th 一律 flex:1。结果是所有列等宽、colspan/rowspan 被忽略、宽表被挤压。
// 这个渲染器接管布局：按内容估算列宽、按占位矩阵还原网格、必要时横向滚动。
//
// 网格线（和表头底色）一律画在这里的包裹 View 上，不要放回 td/th 的 tagsStyles：
// 单元格自身的元素高度只跟自己的文字走，一行里两个格子文字行数不同，边框就画在不同高度上，
// 看起来就是「行对不齐」。包裹 View 由 alignItems:'stretch' 拉成同高，线才连得起来。

// 与 renderHtmlStyles 的 baseFontSize 保持一致
const BASE_FONT_SIZE = 16
const GRID_LINE_WIDTH = 1
const MIN_COLUMN_WIDTH = proportionalScale(72)
const MAX_COLUMN_WIDTH = proportionalScale(220)
// 等比压缩后列宽低于这个值就别硬塞进屏幕了，改为横向滚动
const SHRINK_FLOOR = proportionalScale(96)
// td/th 的左右内边距合计（renderHtmlStyles 里是 1em × 2；proportionalScale 是线性的）
const CELL_HORIZONTAL_PADDING = proportionalScale(BASE_FONT_SIZE) * 2

/**
 * RenderHTML 的 table 渲染器。挂到 renderers={{ table: ArticleTable }}，
 * 颜色由 renderersProps.table 传入（见 createArticleRenderHtmlProps 的 tableProps）。
 */
const ArticleTable = (props) => {
    const { tnode, style, TDefaultRenderer } = props
    const contentWidth = useContentWidth()
    const { borderColor, headerBackgroundColor } = useRendererProps('table') ?? {}
    const fontSize = proportionalFontScale(BASE_FONT_SIZE)

    const layout = useMemo(() => {
        const { grid, columnCount } = buildGrid(collectRows(tnode))
        if (!columnCount) return null

        return {
            grid,
            ...buildColumnWidths({
                grid,
                columnCount,
                fontSize,
                // RN 是 border-box：表格自己的左边框要从可用宽度里先扣掉，
                // 否则各列之和比内容盒宽 1px，最后一列的右边框被挤到盒子外，Android 上直接裁没
                availableWidth: Math.max(0, (contentWidth || 0) - GRID_LINE_WIDTH),
                minColumnWidth: MIN_COLUMN_WIDTH,
                maxColumnWidth: MAX_COLUMN_WIDTH,
                shrinkFloor: SHRINK_FLOOR,
                cellPadding: CELL_HORIZONTAL_PADDING,
            }),
        }
    }, [tnode, fontSize, contentWidth])

    // 解析不出行列（空表格、结构异常）时退回默认渲染，别把内容整个吞掉
    if (!layout) return <TDefaultRenderer {...props} />

    const { grid, widths, totalWidth, scrollable } = layout
    const spanWidth = (start, colSpan) => {
        let width = 0
        for (let i = start; i < start + colSpan; i += 1) width += widths[i] ?? 0
        return width
    }

    // 表格画上/左，单元格画右/下，拼起来才是 1px 的网格线（RN 没有 border-collapse）
    const table = (
        <View style={[style, styles.table, { width: totalWidth + GRID_LINE_WIDTH, borderColor }]}>
            {grid.map((slots, rowIndex) => (
                <View key={rowIndex} style={styles.row}>
                    {slots.map(({ cell, colSpan, start, drawBottom }, slotIndex) => (
                        <View
                            key={slotIndex}
                            style={{
                                width: spanWidth(start, colSpan),
                                borderRightWidth: GRID_LINE_WIDTH,
                                borderBottomWidth: drawBottom ? GRID_LINE_WIDTH : 0,
                                borderColor,
                                backgroundColor:
                                    cell?.tagName === 'th' ? headerBackgroundColor : undefined,
                            }}
                        >
                            {cell ? <TNodeRenderer tnode={cell} /> : null}
                        </View>
                    ))}
                </View>
            ))}
        </View>
    )

    if (!scrollable) return table

    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller}>
            {table}
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    table: {
        borderTopWidth: GRID_LINE_WIDTH,
        borderLeftWidth: GRID_LINE_WIDTH,
    },
    scroller: {
        // 不加会跟着父容器纵向拉伸
        flexGrow: 0,
    },
    row: {
        flexDirection: 'row',
        // 同一行的单元格等高，边框才连得上
        alignItems: 'stretch',
    },
})

export default ArticleTable
