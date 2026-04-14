import { StyleSheet } from 'react-native'
import { proportionalFontScale } from '@/utils/size-matters'

/**
 * 基于 proportionalFontScale 的全局字号样式，供 StyleSheet 场景复用。
 * 用法：style={[proportionalFontStyles.fontSize14, otherStyle]}
 */
export const proportStyles = StyleSheet.create({
    fontSize12: {
        fontSize: proportionalFontScale(12),
    },
    fontSize13: {
        fontSize: proportionalFontScale(13),
    },
    fontSize14: {
        fontSize: proportionalFontScale(14),
    },
    fontSize15: {
        fontSize: proportionalFontScale(15),
    },
    fontSize16: {
        fontSize: proportionalFontScale(16),
    },
    fontSize17: {
        fontSize: proportionalFontScale(17),
    },
    fontSize18: {
        fontSize: proportionalFontScale(18),
    },
    fontSize20: {
        fontSize: proportionalFontScale(20),
    },
    fontSize22: {
        fontSize: proportionalFontScale(22),
    },
    fontSize24: {
        fontSize: proportionalFontScale(24),
    },
    fontSize28: {
        fontSize: proportionalFontScale(28),
    },
    fontSize30: {
        fontSize: proportionalFontScale(30),
    },
    fontSize32: {
        fontSize: proportionalFontScale(32),
    },
    paddingVertica2: {
        paddingVertical: proportionalFontScale(2),
    },
    paddingHorizonta2: {
        paddingHorizontal: proportionalFontScale(2),
    },
    paddingVertica4: {
        paddingVertical: proportionalFontScale(4),
    },
    paddingHorizonta4: {
        paddingHorizontal: proportionalFontScale(4),
    },
    paddingVertica6: {
        paddingVertical: proportionalFontScale(6),
    },
    paddingHorizonta6: {
        paddingHorizontal: proportionalFontScale(6),
    },
    paddingVertica8: {
        paddingVertical: proportionalFontScale(8),
    },
    paddingHorizonta8: {
        paddingHorizontal: proportionalFontScale(8),
    },
    paddingVertica10: {
        paddingVertical: proportionalFontScale(10),
    },
    paddingHorizonta10: {
        paddingHorizontal: proportionalFontScale(10),
    },
})
