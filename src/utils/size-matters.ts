import { Dimensions } from 'react-native'

const { width, height } = Dimensions.get('window')
const [shortDimension, longDimension] = width < height ? [width, height] : [height, width]

export const guidelineBaseWidth = 390
export const guidelineBaseHeight = 844

export const scale = (size: number) => (shortDimension / guidelineBaseWidth) * size
export const verticalScale = (size: number) => (longDimension / guidelineBaseHeight) * size
export const moderateScale = (size: number, factor = 0.5) =>
    size + (scale(size) - size) * factor
export const moderateVerticalScale = (size: number, factor = 0.5) =>
    size + (verticalScale(size) - size) * factor

// Use proportional sizing when UI should scale directly from the iPhone 12 Pro baseline.
export const proportionalScale = scale
export const proportionalVerticalScale = verticalScale
export const proportionalFontScale = scale

export const s = scale
export const vs = verticalScale
export const ms = moderateScale
export const mvs = moderateVerticalScale
export const ps = proportionalScale
export const pvs = proportionalVerticalScale
export const pfs = proportionalFontScale
