import React, { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { useSelector } from 'react-redux'
import { jsTheme } from '@/theme/jstheme'
import AppText from '@/components/AppText'

const DashedUnderlineText = ({
    children,
    style,
    containerStyle,
    dashColor,
    dashLength = 4,
    dashGap = 3,
    strokeWidth = 1,
    subtle = false,
    className = '',
    fontFamily = 'regular',
}) => {
    const [textWidth, setTextWidth] = useState(0)
    const theme = useSelector((state) => state.user.theme)
    const defaultColor = subtle ? jsTheme[theme].colorTextSubtle : jsTheme[theme].colorTextPrimary
    const lineColor = dashColor || defaultColor
    const textClassName = [
        subtle ? 'text-[--color-text-subtle]' : 'text-[--color-text-primary]',
        className,
    ]
        .filter(Boolean)
        .join(' ')

    return (
        <View style={[styles.container, containerStyle]}>
            <AppText
                fontFamily={fontFamily}
                useFontForAllLanguages
                className={textClassName}
                style={[styles.text, style]}
                onLayout={(event) => {
                    const { width } = event.nativeEvent.layout
                    if (Math.abs(width - textWidth) > 0.5) {
                        setTextWidth(width)
                    }
                }}
            >
                {children}
            </AppText>

            {textWidth > 0 && (
                <Svg height={strokeWidth} width={textWidth} style={styles.underline}>
                    <Line
                        x1={0}
                        y1={strokeWidth / 2}
                        x2={textWidth}
                        y2={strokeWidth / 2}
                        stroke={lineColor}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${dashLength},${dashGap}`}
                    />
                </Svg>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        alignSelf: 'flex-end',
        paddingBottom: 1,
    },
    text: {
        fontSize: 14,
        // lineHeight: 18,
    },
    underline: {
        position: 'absolute',
        left: 0,
        bottom: 1,
    },
})

export default DashedUnderlineText
