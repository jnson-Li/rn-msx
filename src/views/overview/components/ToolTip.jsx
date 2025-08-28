import inter from '@/assets/iconfont/Inter_18pt-Light.ttf'
import {
    Circle,
    useFont,
    Text as SkiaText,
    RoundedRect,
    Group,
    Shadow,
} from '@shopify/react-native-skia'
import { useDerivedValue } from 'react-native-reanimated'

function ToolTip({ x, y, value, parentLayout }) {
    const font = useFont(inter, 12)
    const formattedDate = useDerivedValue(() => {
        return '$ ' + value.y.highTmp.value.value
    }, [value.y.highTmp.value])
    const RectLyout = useDerivedValue(() => {
        if (!font) {
            return 100
        }
        const labelX = value.x.value.value
        const labelY = value.y.highTmp.value.value.toString()
        const { width: twX } = font.measureText(labelX)
        const { width: twY } = font.measureText(labelY)
        const maxWidth = Math.max(twX, twY)
        return maxWidth + 30
    }, [value.y.highTmp.value, value.x.value, font])
    const tipPosionX = useDerivedValue(() => {
        let tx = x.value + 20
        if (x.value < 40) {
            tx = 40
        }
        if (x.value > 180) {
            tx = 180
        }

        return tx
    }, [x.value, y.value])
    const tipPosionY = useDerivedValue(() => {
        let ty = y.value + 20
        if (y.value < 40) {
            ty = 40
        }
        if (y.value > 200) {
            ty = 170
        }

        return ty
    }, [y.value, x.value])
    const title1 = useDerivedValue(() => {
        return tipPosionY.value + 16
    }, [tipPosionY.value])
    const title2 = useDerivedValue(() => {
        return tipPosionY.value + 36
    }, [tipPosionY.value])
    const titleLeft = useDerivedValue(() => {
        return tipPosionX.value + 14
    }, [tipPosionX.value])

    return (
        <>
            <Circle cx={x} cy={y} r={6} color="#3B8356" />
            <Group>
                <Shadow dx={1} dy={1} blur={6} color="#fff" />
                <Shadow dx={-1} dy={-1} blur={6} color="rgba(0,0,0,0.05)" />
                <RoundedRect
                    x={tipPosionX}
                    y={tipPosionY}
                    width={RectLyout}
                    height={44}
                    color="#FFF"
                    r={6}
                    opacity={0.8}
                ></RoundedRect>
            </Group>
            <SkiaText text={value.x.value} color="#3B8356" font={font} x={titleLeft} y={title2} />
            <SkiaText text={formattedDate} color="#3B8356" font={font} x={titleLeft} y={title1} />
        </>
    )
}

export default ToolTip
