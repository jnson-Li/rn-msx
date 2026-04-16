import { StyleSheet } from 'react-native'
import { ms, pfs, ps } from '@/utils/size-matters'

/**
 * 全局比例样式（可维护版本）
 *
 * 规则：
 * - 字体使用 pfs：fs14 -> { fontSize: pfs(14) }
 * - 间距使用 ps：pv8/ph12/p16/mt10 ...
 * - 圆角使用 ms：br12 -> { borderRadius: ms(12, 0.4) }
 *
 * 兼容：
 * - 保留旧版 key（fontSize14 / paddingVertica8 ...）避免一次性改全项目。
 */
const createRange = (start, end) =>
    Array.from({ length: end - start + 1 }, (_, index) => start + index)

const FONT_SIZES = createRange(12, 50)
const SPACE_SIZES = createRange(1, 50)
const RADIUS_SIZES = createRange(1, 50)
const BORDER_WIDTH_SIZES = [1]

const fontStyles = FONT_SIZES.reduce((acc, size) => {
    acc[`fs${size}`] = { fontSize: pfs(size) }
    // 旧命名兼容
    acc[`fontSize${size}`] = acc[`fs${size}`]
    return acc
}, {})

const spacingStyles = SPACE_SIZES.reduce((acc, size) => {
    const scaled = ps(size)
    acc[`p${size}`] = { padding: scaled }
    acc[`pt${size}`] = { paddingTop: scaled }
    acc[`pr${size}`] = { paddingRight: scaled }
    acc[`pb${size}`] = { paddingBottom: scaled }
    acc[`pl${size}`] = { paddingLeft: scaled }
    acc[`ph${size}`] = { paddingHorizontal: scaled }
    acc[`pv${size}`] = { paddingVertical: scaled }
    acc[`m${size}`] = { margin: scaled }
    acc[`mt${size}`] = { marginTop: scaled }
    acc[`mr${size}`] = { marginRight: scaled }
    acc[`mb${size}`] = { marginBottom: scaled }
    acc[`mh${size}`] = { marginHorizontal: scaled }
    acc[`mv${size}`] = { marginVertical: scaled }
    acc[`ml${size}`] = { marginLeft: scaled }
    acc[`mx${size}`] = { marginHorizontal: scaled }
    acc[`my${size}`] = { marginVertical: scaled }
    acc[`gap${size}`] = { gap: scaled }
    acc[`rgap${size}`] = { rowGap: scaled }
    acc[`cgap${size}`] = { columnGap: scaled }
    // 旧命名兼容（含旧拼写）
    acc[`paddingVertical${size}`] = acc[`pv${size}`]
    acc[`paddingHorizontal${size}`] = acc[`ph${size}`]
    acc[`paddingVertica${size}`] = acc[`pv${size}`]
    acc[`paddingHorizonta${size}`] = acc[`ph${size}`]
    return acc
}, {})

const radiusStyles = RADIUS_SIZES.reduce((acc, size) => {
    acc[`br${size}`] = { borderRadius: ms(size, 0.4) }
    return acc
}, {})

const borderStyles = BORDER_WIDTH_SIZES.reduce((acc, size) => {
    const scaled = ps(size)
    acc[`bw${size}`] = { borderWidth: scaled }
    acc[`btw${size}`] = { borderTopWidth: scaled }
    acc[`brw${size}`] = { borderRightWidth: scaled }
    acc[`bbw${size}`] = { borderBottomWidth: scaled }
    acc[`blw${size}`] = { borderLeftWidth: scaled }
    acc[`bxw${size}`] = { borderStartWidth: scaled, borderEndWidth: scaled }
    acc[`byw${size}`] = { borderTopWidth: scaled, borderBottomWidth: scaled }
    return acc
}, {})

const hairlineStyles = {
    hairline: { borderWidth: StyleSheet.hairlineWidth },
    hairlineTop: { borderTopWidth: StyleSheet.hairlineWidth },
    hairlineRight: { borderRightWidth: StyleSheet.hairlineWidth },
    hairlineBottom: { borderBottomWidth: StyleSheet.hairlineWidth },
    hairlineLeft: { borderLeftWidth: StyleSheet.hairlineWidth },
}

const sizeStyles = SPACE_SIZES.reduce((acc, size) => {
    const scaled = ps(size)
    acc[`w${size}`] = { width: scaled }
    acc[`h${size}`] = { height: scaled }
    acc[`wh${size}`] = { width: scaled, height: scaled }
    acc[`minW${size}`] = { minWidth: scaled }
    acc[`maxW${size}`] = { maxWidth: scaled }
    acc[`minH${size}`] = { minHeight: scaled }
    acc[`maxH${size}`] = { maxHeight: scaled }
    return acc
}, {})

const lineHeightStyles = FONT_SIZES.reduce((acc, size) => {
    // 绝对行高（兼容旧规则）
    acc[`lh${size}`] = { lineHeight: pfs(size) }
    // 比例行高：tight(1.4) / normal(1.5) / loose(1.7)
    acc[`lht${size}`] = { lineHeight: pfs(Number((size * 1.4).toFixed(2))) }
    acc[`lhn${size}`] = { lineHeight: pfs(Number((size * 1.5).toFixed(2))) }
    acc[`lhl${size}`] = { lineHeight: pfs(Number((size * 1.7).toFixed(2))) }
    return acc
}, {})

export const proportStyles = StyleSheet.create({
    ...fontStyles,
    ...lineHeightStyles,
    ...spacingStyles,
    ...radiusStyles,
    ...borderStyles,
    ...hairlineStyles,
    ...sizeStyles,
})

export default proportStyles
