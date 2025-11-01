import React from 'react'
import { Text, View, StyleSheet } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

const DottedUnderlineText = ({
    children,
    style,
    dotColor = '#000',
    dotSize = 2,
    dotSpacing = 1,
    dotOffset = 1, // 点距离文字的间距
}) => {
    const [textWidth, setTextWidth] = React.useState(0)

    return (
        <View style={styles.container}>
            <Text
                className="text-[--color-text-primary]"
                style={[styles.text, style]}
                onLayout={(event) => {
                    const { width } = event.nativeEvent.layout
                    setTextWidth(width)
                }}
            >
                {children}
            </Text>

            {textWidth > 0 && (
                <Svg height={dotSize + dotOffset} width={textWidth}>
                    {Array.from({ length: Math.floor(textWidth / (dotSize + dotSpacing)) }).map(
                        (_, index) => (
                            <Circle
                                key={index}
                                cx={index * (dotSize + dotSpacing) + dotSize / 2}
                                cy={dotSize / 2 + dotOffset}
                                r={dotSize / 2}
                                fill={dotColor}
                            />
                        ),
                    )}
                </Svg>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        alignSelf: 'flex-start',
    },
    text: {
        fontSize: 14,
    },
})

export default DottedUnderlineText

// 使用
{
    /* <DottedUnderlineText 
  dotColor="#ff0000" 
  dotSize={3} 
  dotSpacing={3}
>
  红色点状下划线
</DottedUnderlineText> */
}
