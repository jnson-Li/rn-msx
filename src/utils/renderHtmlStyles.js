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
        // 表格网格线与表头底色由 ArticleTable 画在包裹 View 上，
        // 页面把这个透传给 renderersProps.table
        tableProps: {
            borderColor,
            headerBackgroundColor: surfaceColor,
        },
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
            // 表格布局由 ArticleTable 渲染器接管（见 src/components/ArticleTable.jsx）。
            // 边框和表头底色都不能写在这里：单元格元素的高度只跟自身文字走，
            // 同一行里文字行数不同就会把线画在不同高度上（行对不齐）、底色也只填一半。
            // 这两样交给渲染器画在等高的包裹 View 上，这里只留外边距、文字样式和内边距。
            table: {
                marginTop: emVertical(baseFontSize, 1),
                marginBottom: emVertical(baseFontSize, 1),
            },
            th: {
                color: resolvedTextColor,
                fontWeight: '600',
                paddingHorizontal: emHorizontal(baseFontSize, 1),
                paddingVertical: emVertical(baseFontSize, 0.5),
            },
            td: {
                color: resolvedTextColor,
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
