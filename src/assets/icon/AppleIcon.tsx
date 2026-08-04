import React from 'react'
import {
    Svg, G, Rect, Path, Defs, Filter,
    FeFlood, FeBlend, FeColorMatrix, FeOffset, FeGaussianBlur, FeComposite,
    LinearGradient, Stop,
} from 'react-native-svg'

type AppleIconProps = {
    size?: number
}

const AppleIcon = ({ size = 86 }: AppleIconProps) => {
    return (
        <Svg width={size} height={size} viewBox="0 0 86 86" fill="none">
            <G filter="url(#filter0_i_16094_49175)">
                <Rect width={86} height={86} rx={14} fill="url(#paint0_linear_16094_49175)" />
                <Rect x={0.5} y={0.5} width={85} height={85} rx={13.5} stroke="url(#paint1_linear_16094_49175)" />
            </G>
            <Path
                d="M60.9422 34.9797C60.6703 35.1906 55.8703 37.8953 55.8703 43.9094C55.8703 50.8656 61.9781 53.3266 62.1609 53.3875C62.1328 53.5375 61.1906 56.7578 58.9406 60.0391C56.9344 62.9266 54.8391 65.8094 51.6516 65.8094C48.4641 65.8094 47.6437 63.9578 43.9641 63.9578C40.3781 63.9578 39.1031 65.8703 36.1875 65.8703C33.2719 65.8703 31.2375 63.1984 28.8984 59.9172C26.1891 56.0641 24 50.0781 24 44.3969C24 35.2844 29.925 30.4516 35.7562 30.4516C38.8547 30.4516 41.4375 32.4859 43.3828 32.4859C45.2344 32.4859 48.1219 30.3297 51.6469 30.3297C52.9828 30.3297 57.7828 30.4516 60.9422 34.9797ZM49.9734 26.4719C51.4312 24.7422 52.4625 22.3422 52.4625 19.9422C52.4625 19.6094 52.4344 19.2719 52.3734 19C50.0016 19.0891 47.1797 20.5797 45.4781 22.5531C44.1422 24.0719 42.8953 26.4719 42.8953 28.9047C42.8953 29.2703 42.9562 29.6359 42.9844 29.7531C43.1344 29.7813 43.3781 29.8141 43.6219 29.8141C45.75 29.8141 48.4266 28.3891 49.9734 26.4719Z"
                fill="white"
                fillOpacity={0.5}
            />
            <Defs>
                <Filter id="filter0_i_16094_49175" x={-4} y={-4} width={94} height={94} filterUnits="userSpaceOnUse">
                    <FeFlood floodOpacity={0} result="BackgroundImageFix" />
                    <FeBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
                    <FeColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
                    <FeOffset dy={1} />
                    <FeGaussianBlur stdDeviation={0.5} />
                    <FeComposite in2="hardAlpha" operator="arithmetic" k2={-1} k3={1} />
                    <FeColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.5 0" />
                    <FeBlend mode="normal" in2="shape" result="effect1_innerShadow_16094_49175" />
                </Filter>
                <LinearGradient id="paint0_linear_16094_49175" x1={43} y1={0} x2={43} y2={86} gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white" stopOpacity={0.5} />
                    <Stop offset={1} stopColor="black" stopOpacity={0.5} />
                </LinearGradient>
                <LinearGradient id="paint1_linear_16094_49175" x1={46} y1={86} x2={46} y2={4.73059e-7} gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white" stopOpacity={0.5} />
                    <Stop offset={1} stopColor="white" stopOpacity={0} />
                </LinearGradient>
            </Defs>
        </Svg>
    )
}

export default AppleIcon
