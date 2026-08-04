// RenderHTML 表格布局的纯计算部分（不依赖 RN，方便单独验证）。
// 渲染见 src/components/ArticleTable.jsx。

const CJK_PATTERN = /[⺀-鿿豈-﫿＀-￯]/

const isCell = (node) => node?.tagName === 'td' || node?.tagName === 'th'

const toSpan = (value) => Math.max(1, Number.parseInt(value, 10) || 1)

/** thead/tbody/tfoot 的嵌套层级不固定，直接向下找 tr */
export const collectRows = (tnode) => {
    const rows = []

    const walk = (node) => {
        if (!node) return
        if (node.tagName === 'tr') {
            rows.push(node)
            return
        }
        node.children?.forEach(walk)
    }

    walk(tnode)
    return rows
}

export const getTextContent = (node) => {
    if (!node) return ''
    if (node.type === 'text') return node.data ?? ''
    return (node.children ?? []).reduce((text, child) => text + getTextContent(child), '')
}

// RN 没有同步的文本测量 API，按字符估算：CJK 约占 1em，其余约 0.55em
export const estimateTextWidth = (text, fontSize) => {
    let units = 0
    for (const char of text) {
        units += CJK_PATTERN.test(char) ? 1 : 0.55
    }
    return units * fontSize
}

/**
 * 用占位矩阵还原 HTML 表格的真实网格（CSS table fixup 的做法）。
 *
 * 之前只在行内累加 colspan 来定列号，rowspan 完全没算：被上一行竖向跨过的格子空着，
 * 该行后面的单元格就整体左移一列，表现就是「行对不齐」。这里改成先占位再放格子，
 * 并把被跨过的位置补成占位格，保证每一行都铺满 columnCount 列、列边界一致。
 *
 * 返回的每个 slot：
 *   cell       内容单元格的 tnode；被 rowspan 跨过或该行缺格时为 null
 *   drawBottom 是否画下边框。跨行单元格只在它覆盖的最后一行画，中间不画，看起来才是合并的
 */
export const buildGrid = (rows) => {
    const owner = []
    let columnCount = 0

    const ensureRow = (rowIndex) => {
        if (!owner[rowIndex]) owner[rowIndex] = []
        return owner[rowIndex]
    }

    rows.forEach((row, rowIndex) => {
        ensureRow(rowIndex)
        let cursor = 0

        ;(row.children ?? []).filter(isCell).forEach((cell) => {
            // 跳过被上方 rowspan 占掉的位置
            while (owner[rowIndex][cursor]) cursor += 1

            const colSpan = toSpan(cell.attributes?.colspan)
            const rowSpan = toSpan(cell.attributes?.rowspan)
            const record = {
                cell,
                colSpan,
                start: cursor,
                rowIndex,
                endRow: rowIndex + rowSpan - 1,
            }

            for (let r = rowIndex; r <= record.endRow; r += 1) {
                ensureRow(r)
                for (let c = cursor; c < cursor + colSpan; c += 1) owner[r][c] = record
            }

            cursor += colSpan
            columnCount = Math.max(columnCount, cursor)
        })
    })

    const grid = rows.map((_, rowIndex) => {
        const slots = []
        let column = 0

        while (column < columnCount) {
            const record = owner[rowIndex]?.[column]

            if (!record) {
                // 该行缺格（列数不齐），补一个空占位，保证后面的列还对得上
                slots.push({ cell: null, colSpan: 1, start: column, drawBottom: true })
                column += 1
                continue
            }

            slots.push({
                cell: record.rowIndex === rowIndex ? record.cell : null,
                colSpan: record.colSpan,
                start: column,
                drawBottom: record.endRow === rowIndex,
            })
            column += record.colSpan
        }

        return slots
    })

    return { grid, columnCount }
}

/**
 * 列宽策略：
 *   1. 按内容估算每列所需宽度，夹在 [minColumnWidth, maxColumnWidth]
 *   2. 比正文窄 -> 等比放大撑满，避免右侧留白
 *   3. 比正文宽 -> 先试等比压缩塞进屏幕（文字换行即可）；压到低于 shrinkFloor
 *      就说明列太多、再压就没法看了，这时保持原宽交给横向滚动
 */
export const buildColumnWidths = ({
    grid,
    columnCount,
    fontSize,
    availableWidth,
    minColumnWidth,
    maxColumnWidth,
    shrinkFloor,
    cellPadding,
}) => {
    const widths = new Array(columnCount).fill(minColumnWidth)
    const neededWidth = (cell) => estimateTextWidth(getTextContent(cell), fontSize) + cellPadding

    const eachCell = (visit) => {
        grid.forEach((slots) => {
            slots.forEach((slot) => {
                if (slot.cell) visit(slot)
            })
        })
    }

    // 单列单元格决定基准列宽；超过上限的让文字换行，不无限撑宽
    eachCell(({ cell, colSpan, start }) => {
        if (colSpan !== 1) return
        widths[start] = Math.max(widths[start], Math.min(neededWidth(cell), maxColumnWidth))
    })

    // 跨列单元格：所覆盖的列加起来不够宽时，把缺口均摊回去
    eachCell(({ cell, colSpan, start }) => {
        if (colSpan < 2) return

        const want = Math.min(neededWidth(cell), maxColumnWidth * colSpan)
        let current = 0
        for (let i = start; i < start + colSpan; i += 1) current += widths[i] ?? 0
        if (want <= current) return

        const extra = (want - current) / colSpan
        for (let i = start; i < start + colSpan; i += 1) widths[i] = (widths[i] ?? 0) + extra
    })

    const natural = widths.reduce((sum, width) => sum + width, 0)
    let scaled = widths
    let scrollable = false

    if (natural > 0 && availableWidth > 0) {
        const ratio = availableWidth / natural

        if (natural < availableWidth) {
            scaled = widths.map((width) => width * ratio)
        } else if (natural > availableWidth) {
            const shrunk = widths.map((width) => width * ratio)
            if (shrunk.every((width) => width >= shrinkFloor)) scaled = shrunk
            else scrollable = true
        }
    }

    // 取整，否则相邻单元格的边框会出现半像素缝隙；塞进屏幕时把取整误差补到最后一列，
    // 保证各列之和正好等于可用宽度，右边框刚好落在内容盒边缘而不是被裁掉
    const rounded = scaled.map((width) => Math.round(width))
    if (!scrollable && availableWidth > 0 && rounded.length) {
        const drift = availableWidth - rounded.reduce((sum, width) => sum + width, 0)
        rounded[rounded.length - 1] += drift
    }

    return {
        widths: rounded,
        totalWidth: rounded.reduce((sum, width) => sum + width, 0),
        scrollable,
    }
}
