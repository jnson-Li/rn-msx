import {
    proportionalFontScale,
    proportionalScale,
    proportionalVerticalScale,
} from '@/utils/size-matters'

const emFont = (baseFontSize, multiplier) => proportionalFontScale(baseFontSize * multiplier)
const emVertical = (baseFontSize, multiplier) =>
    proportionalVerticalScale(baseFontSize * multiplier)
const emHorizontal = (baseFontSize, multiplier) => proportionalScale(baseFontSize * multiplier)

export const createArticleRenderHtmlProps = ({
    textColor,
    weakTextColor,
    linkColor = '#4a99e9',
    borderColor = 'rgba(127, 127, 127, 0.24)',
    surfaceColor = 'rgba(127, 127, 127, 0.12)',
    baseFontSize = 16,
} = {}) => {
    const resolvedTextColor = textColor || '#111111'
    const resolvedWeakTextColor = weakTextColor || resolvedTextColor

    const baseTextStyle = {
        color: resolvedTextColor,
        fontSize: proportionalFontScale(baseFontSize),
        lineHeight: proportionalVerticalScale(baseFontSize * 1.75),
    }

    return {
        baseStyle: baseTextStyle,
        tagsStyles: {
            h1: {
                color: resolvedTextColor,
                fontSize: emFont(baseFontSize, 2),
                lineHeight: emVertical(baseFontSize, 2.6),
                fontWeight: '700',
                marginTop: emVertical(baseFontSize, 0.67),
                marginBottom: emVertical(baseFontSize, 0.67),
            },
            h2: {
                color: resolvedTextColor,
                fontSize: emFont(baseFontSize, 1.5),
                lineHeight: emVertical(baseFontSize, 2.025),
                fontWeight: '600',
                marginTop: emVertical(baseFontSize, 0.83),
                marginBottom: emVertical(baseFontSize, 0.83),
            },
            h3: {
                color: resolvedTextColor,
                fontSize: emFont(baseFontSize, 1.17),
                lineHeight: emVertical(baseFontSize, 1.638),
                fontWeight: '600',
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
            },
            h4: {
                color: resolvedTextColor,
                fontSize: emFont(baseFontSize, 1),
                lineHeight: emVertical(baseFontSize, 1.5),
                fontWeight: '600',
                marginTop: emVertical(baseFontSize, 1.33),
                marginBottom: emVertical(baseFontSize, 1.33),
            },
            h5: {
                color: resolvedTextColor,
                fontSize: emFont(baseFontSize, 0.83),
                lineHeight: emVertical(baseFontSize, 1.245),
                fontWeight: '600',
                marginTop: emVertical(baseFontSize, 1.67),
                marginBottom: emVertical(baseFontSize, 1.67),
            },
            h6: {
                color: resolvedTextColor,
                fontSize: emFont(baseFontSize, 0.67),
                lineHeight: emVertical(baseFontSize, 1.005),
                fontWeight: '600',
                marginTop: emVertical(baseFontSize, 2.33),
                marginBottom: emVertical(baseFontSize, 2.33),
            },
            p: {
                ...baseTextStyle,
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
            },
            ul: {
                ...baseTextStyle,
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
                paddingLeft: emHorizontal(baseFontSize, 2),
            },
            ol: {
                ...baseTextStyle,
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
                paddingLeft: emHorizontal(baseFontSize, 2),
            },
            li: {
                ...baseTextStyle,
                // marginTop: 0,
                // marginBottom: 0,
                // paddingTop: emVertical(baseFontSize, 0.25),
                // paddingBottom: emVertical(baseFontSize, 0.25),
            },
            a: {
                color: linkColor,
                textDecorationLine: 'underline',
            },
            blockquote: {
                color: resolvedWeakTextColor,
                fontStyle: 'italic',
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
                paddingLeft: emHorizontal(baseFontSize, 1),
                borderLeftWidth: proportionalScale(4),
                borderLeftColor: borderColor,
            },
            code: {
                color: resolvedTextColor,
                backgroundColor: surfaceColor,
                paddingHorizontal: emHorizontal(baseFontSize, 0.4),
                paddingVertical: emVertical(baseFontSize, 0.2),
                borderRadius: proportionalScale(3),
                fontFamily: 'monospace',
                fontSize: emFont(baseFontSize, 0.9),
            },
            pre: {
                backgroundColor: surfaceColor,
                padding: emHorizontal(baseFontSize, 1),
                borderRadius: proportionalScale(5),
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
            },
            table: {
                width: '100%',
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
                borderWidth: 1,
                borderColor,
            },
            th: {
                color: resolvedTextColor,
                backgroundColor: surfaceColor,
                fontWeight: '600',
                borderWidth: 1,
                borderColor,
                paddingHorizontal: emHorizontal(baseFontSize, 1),
                paddingVertical: emVertical(baseFontSize, 0.5),
            },
            td: {
                color: resolvedTextColor,
                borderWidth: 1,
                borderColor,
                paddingHorizontal: emHorizontal(baseFontSize, 1),
                paddingVertical: emVertical(baseFontSize, 0.5),
            },
            img: {
                maxWidth: '100%',
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
                borderRadius: proportionalScale(4),
            },
            hr: {
                borderTopWidth: 1,
                borderTopColor: borderColor,
                marginTop: emVertical(baseFontSize, 2),
                marginBottom: emVertical(baseFontSize, 2),
            },
            strong: {
                color: resolvedTextColor,
                fontWeight: '700',
            },
            b: {
                color: resolvedTextColor,
                fontWeight: '700',
            },
            em: {
                fontStyle: 'italic',
            },
            i: {
                fontStyle: 'italic',
            },
            del: {
                textDecorationLine: 'line-through',
            },
            s: {
                textDecorationLine: 'line-through',
            },
            u: {
                textDecorationLine: 'underline',
            },
        },
    }
}
