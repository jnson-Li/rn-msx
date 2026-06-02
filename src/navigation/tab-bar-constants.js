import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

/** 中间「交易」Tab 向上凸出设计高度（设计稿 px，需缩放） */
export const TAB_BAR_PROTRUSION_HEIGHT = 24

/** 底部 TabBar 内容区高度（设计稿 px，需缩放） */
export const TAB_BAR_BASE_HEIGHT = 50

export const getScaledTabBarProtrusionHeight = () =>
    proportionalScale(TAB_BAR_PROTRUSION_HEIGHT)

export const getScaledTabBarBaseHeight = () => proportionalVerticalScale(TAB_BAR_BASE_HEIGHT)
