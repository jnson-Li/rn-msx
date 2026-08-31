import { jsTheme } from '@/theme/jstheme'

/**
 * K 线详情页（TradeDetails / ContractDetails / *ChartDetails）的配色。
 *
 * 这些页面原来各自硬编码了一份 FIXED_DARK_COLORS，无论用户选浅色还是深色都强制深色，
 * 于是「设置里选了 Light，进详情页却是黑的」。这里改成跟随主题。
 *
 * 注意：dark 分支的取值和原来那份硬编码常量逐字相同（就是 jsTheme.dark），
 * 所以深色模式下的表现完全不变，只有浅色模式是新增行为。
 */
export const getDetailPageColors = (theme = 'dark', priceColorConfig = {}) => {
    const palette = jsTheme[theme] ?? jsTheme.dark

    return {
        background: palette.bgColor,
        text: palette.colorText,
        subtleText: palette.colorTextSubtle,
        subtleWeakText: palette.colorTextSubtleWeak,
        weakText: palette.colorTextWeak,
        // 涨跌色由用户的「涨跌颜色」配置决定，与明暗主题无关
        upText: priceColorConfig.upColor || palette.colorTextUp,
        downText: priceColorConfig.downColor || palette.colorTextDown,
        borderLine: palette.colorBorderLine,
        primary100: palette.colorBackgroundPrimary100,
        icon: palette.colorIcon,
    }
}

/**
 * 原生 K 线图（rn-kline）的配色。
 *
 * dark 分支刻意采用 rn-kline 的原生默认值（Android KChartView.java 的 parseColor 默认色），
 * 这样把这些 prop 显式传下去在深色模式下是「视觉零改动」，只有浅色模式才真正换色。
 *
 * ⚠️ iOS 只接了 31 个 prop（Android 接了 118 个，见 KlineView.mm vs KlineViewManager.kt）。
 * 下面标 [iOS ✗] 的 prop 在 iOS 上是空转的，iOS 侧的颜色仍来自 ChartStyle.h 的编译期 #define。
 */
export const getKlineChartColors = (theme = 'dark', priceColorConfig = {}) => {
    const isLight = theme === 'light'
    const palette = jsTheme[theme] ?? jsTheme.dark

    return {
        background: palette.bgColor,
        gridLine: isLight ? '#EAEAEA' : '#3d3a3a',
        text: palette.colorText,
        upText: priceColorConfig.upColor || palette.colorTextUp,
        downText: priceColorConfig.downColor || palette.colorTextDown,

        // 坐标轴/图例文字 [iOS ✗ — ChartColors_yAxisTextColor 等]
        axisText: isLight ? '#8d8d8d' : '#6D87A8',
        // 主图最高/最低价标签 [iOS ✗] —— 原生默认是纯白，浅色背景下会直接看不见
        limitText: isLight ? '#000000' : '#FFFFFF',

        // 右侧最新价标签（iOS 已接）
        priceLabelText: palette.colorText,
        priceLabelBackground: palette.bgColor,
        // 最新价横线 [iOS ✗]
        priceLine: isLight ? '#8d8d8d' : '#6D87A8',
        priceLineRight: isLight ? '#8d8d8d' : '#4B85A6',

        // ⚠️ 以下长按（十字线 + 气泡 + 信息浮层）相关的 prop iOS 依然不接线，
        // 但 iOS 侧已按同一套取值在 ChartStyle.h 里做了浅色分支（ChartColors_crossLineColor /
        // selectedLabelBgColor / selectedPriceBoxBgColor / markerTextColor），所以两端颜色一致。
        // 改这里的浅色值时记得同步改那边，否则 iOS 不会跟着变。
        // 背景：iOS 原来整条长按链路的线和字都写死 [UIColor whiteColor]，浅色主题下白字画在
        // 白底上 —— QA 现象是「长按只剩一条灰竖带，时间/开/高/低/收/成交量全都没有」。

        // 长按十字线
        // ⚠️ 这些 prop 在 Android 侧是 String，最终走 Color.parseColor（KlineViewManager
        // 的 value.toColorInt()），它只认 #RRGGBB / #AARRGGBB —— 传 CSS 的 rgba(...) 会直接
        // 抛 IllegalArgumentException: Unknown color 让整页崩掉。带透明度一律写 #AARRGGBB。
        crossXLine: isLight ? '#333333' : '#CFD3E9',
        // Android 竖线已改为细虚线，必须使用不透明色，否则 10% alpha 基本不可见。
        crossYLine: isLight ? '#333333' : '#CFD3E9',
        crossY: isLight ? '#333333' : '#CFD3E9',
        crossBig: isLight ? '#9A333333' : '#9ACFD3E9',

        // 长按时 X 轴时间标签
        selectedLabelBackground: isLight ? '#333333' : '#CFD3E9',
        selectedLabelText: isLight ? '#ffffff' : '#6D87A8',
        // 十字横线右侧价格/涨跌幅标签，明暗主题固定使用同一背景。
        selectedPriceBoxBackground: '#383838',

        // 长按详情框：背景约 90% 不透明，可透出少量 K 线；Android 使用 #AARRGGBB。
        selectedInfoBox: isLight
            ? {
                  textColor: '#000000',
                  keyColor: '#626262',
                  valueColor: '#000000',
                  backgroundColor: '#E6F5F5F5',
              }
            : {
                  textColor: '#FFFFFF',
                  keyColor: '#B3FFFFFF',
                  valueColor: '#FFFFFF',
                  backgroundColor: '#E6141415',
              },
    }
}
