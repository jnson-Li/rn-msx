import React, { useState } from 'react'
import { Text, View, StyleSheet } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

const DottedUnderlineText = ({
    children,
    style,
    dotColor = '#000',
    dotSize = 2,
    dotSpacing = 1,
    dotOffset = 0, // 点距离文字的间距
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
                <Svg
                    height={dotSize + dotOffset}
                    width={textWidth}
                    style={{ position: 'absolute', bottom: 0 }}
                >
                    {Array.from({
                        length: Math.ceil(textWidth / (dotSize + dotSpacing)),
                    }).map((_, i) => (
                        <Circle
                            key={i}
                            cx={i * (dotSize + dotSpacing) + dotSize / 2}
                            cy={dotSize / 2 + dotOffset / 2}
                            r={dotSize / 2}
                            fill={dotColor}
                        />
                    ))}
                </Svg>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        alignSelf: 'flex-start',
        position: 'relative',
    },
    text: {
        fontSize: 14,
    },
})

export default DottedUnderlineText
