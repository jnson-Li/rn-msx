import React from 'react'
import { useSelector } from 'react-redux'

import StageSliderReanimated from '@/components/StageSliderReanimated'
import { jsTheme } from '@/theme/jstheme'
import { proportionalScale, proportionalVerticalScale } from '@/utils/size-matters'

const scaleUp = (size) => proportionalScale(size)
const scaleUpVertical = (size) => proportionalVerticalScale(size)

export default function TradeAmountSlider({
    stages = 5,
    initialStage = 0,
    onStageChange,
    onPercentChange,
    style,
}) {
    const theme = useSelector((state) => state.user.theme)

    return (
        <StageSliderReanimated
            stages={stages}
            initialStage={initialStage}
            activeColor={jsTheme[theme].colorText}
            inactiveColor={jsTheme[theme].colorBackgroundPrimary100}
            circleRadius={4}
            dotSize={12}
            lineThickness={2}
            onStageChange={onStageChange}
            onPercentChange={onPercentChange}
            style={[
                {
                    height: 36,
                    paddingTop: scaleUpVertical(12),
                    marginBottom: scaleUpVertical(12),
                },
                style,
            ]}
        />
    )
}
