import React, { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import Svg, { Line } from 'react-native-svg'

const DashedUnderlineText = ({
    children,
    style,
    dashColor = '#000',
    dashLength = 4,
    dashGap = 3,
    strokeWidth = 1,
}) => {
    const [textWidth, setTextWidth] = useState(0)

    return (
        <View style={styles.container}>
            <Text
                className="text-[--color-text-primary]"
                style={[styles.text, style]}
                onLayout={(event) => {
                    const { width } = event.nativeEvent.layout
                    if (Math.abs(width - textWidth) > 0.5) {
                        setTextWidth(width)
                    }
                }}
            >
                {children}
            </Text>

            {textWidth > 0 && (
                <Svg height={strokeWidth} width={textWidth} style={styles.underline}>
                    <Line
                        x1={0}
                        y1={strokeWidth / 2}
                        x2={textWidth}
                        y2={strokeWidth / 2}
                        stroke={dashColor}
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
        paddingBottom: 2,
    },
    text: {
        fontSize: 14,
        lineHeight: 18,
    },
    underline: {
        position: 'absolute',
        left: 0,
        bottom: 0,
    },
})

export default DashedUnderlineText
