import React from 'react'
import Svg, {
    Rect,
    Path,
    G,
    Defs,
    Filter,
    LinearGradient,
    Stop,
    FeFlood,
    FeBlend,
    FeColorMatrix,
    FeOffset,
    FeGaussianBlur,
    FeComposite,
} from 'react-native-svg'
import { useSelector } from 'react-redux'

const AccessKeyIcon = () => {
    const theme = useSelector((state: { user: { theme: string } }) => state.user.theme)

    if (theme === 'dark') {
        return (
            <Svg width={89} height={98} viewBox="0 0 86 98" fill="none">
                <Rect
                    x="0.5"
                    y="12.5"
                    width="85"
                    height="85"
                    rx="13.5"
                    fill="#141415"
                    stroke="url(#paint0_dark)"
                />
                <Path
                    d="M56.9629 4.78802C55.6594 3.24937 53.578 2.16378 51.42 1.40578C46.0749 -0.468594 40.2122 -0.468594 34.8671 1.40578C32.7092 2.16378 30.6277 3.24937 29.3242 4.78802V21.3856C29.3242 21.3856 31.2752 23.1258 34.3971 24.5895L34.8496 27.2939C35.0157 28.2877 35.8571 29.0143 36.8414 29.0143C37.3041 29.0143 37.6789 29.3983 37.6789 29.8722V56.3517L43.0131 61.5589L47.4289 57.263L46.1929 55.1801L47.4289 54.0085L45.4302 51.5353L46.8596 49.8433V46.1985L44.7946 44.506L46.0653 42.5532L45.0487 41.1214L47.4283 38.5181V32.5296L48.7466 29.4796C48.8691 29.1973 49.1424 29.0149 49.444 29.0149C50.4283 29.0149 51.2697 28.2883 51.4359 27.2945L51.8883 24.5889C55.0085 23.1252 56.9612 21.3856 56.9612 21.3856V4.78802H56.9629ZM39.5636 5.6709C39.9752 5.24108 40.5547 4.98377 41.1801 4.98377H45.1065C46.3647 4.98377 47.3938 6.03044 47.3938 7.32688C47.3938 7.9751 47.1346 8.56117 46.723 8.98286C46.3034 9.41268 45.7393 9.67 45.1065 9.67H41.1801C39.9219 9.67 38.8928 8.62332 38.8928 7.32688C38.8928 6.67866 39.1519 6.09259 39.5636 5.6709Z"
                    fill="#BCFF2F"
                />
                <G filter="url(#filter0_dark)">
                    <Path
                        d="M0 41H4.6554C7.46264 41 10.181 41.9842 12.3376 43.7813L17.1061 47.7551C19.6221 49.8518 22.7936 51 26.0687 51H58.0891C61.2681 51 64.3524 49.9181 66.8348 47.9322L72.213 43.6296C74.3408 41.9274 76.9845 41 79.7094 41H86V84C86 91.732 79.732 98 72 98H14C6.26802 98 0 91.732 0 84V41Z"
                        fill="url(#paint1_dark)"
                    />
                    <Path
                        d="M4.65527 41.5C7.34547 41.5 9.95088 42.4429 12.0176 44.165L16.7861 48.1396C19.3919 50.311 22.6765 51.4999 26.0684 51.5H58.0889C61.3814 51.5 64.5764 50.3791 67.1475 48.3223L72.5254 44.0195C74.5643 42.3885 77.0979 41.5001 79.709 41.5H85.5V84C85.5 91.4558 79.4558 97.5 72 97.5H14C6.54416 97.5 0.5 91.4558 0.5 84V41.5H4.65527Z"
                        stroke="url(#paint2_dark)"
                    />
                </G>
                <Defs>
                    <Filter
                        id="filter0_dark"
                        x="-3"
                        y="38"
                        width="92"
                        height="63"
                        filterUnits="userSpaceOnUse"
                    >
                        <FeFlood floodOpacity="0" result="BackgroundImageFix" />
                        <FeBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
                        <FeColorMatrix
                            in="SourceAlpha"
                            type="matrix"
                            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                            result="hardAlpha"
                        />
                        <FeOffset dy="1" />
                        <FeGaussianBlur stdDeviation="0.5" />
                        <FeComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
                        <FeColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.49 0" />
                        <FeBlend mode="normal" in2="shape" result="effect1_innerShadow" />
                    </Filter>
                    <LinearGradient id="paint0_dark" x1="43" y1="12" x2="43" y2="98" gradientUnits="userSpaceOnUse">
                        <Stop stopColor="#393939" />
                        <Stop offset="1" stopColor="white" stopOpacity="0" />
                    </LinearGradient>
                    <LinearGradient id="paint1_dark" x1="43" y1="41" x2="43" y2="98" gradientUnits="userSpaceOnUse">
                        <Stop stopColor="white" stopOpacity="0.5" />
                        <Stop offset="1" stopColor="#393939" stopOpacity="0.5" />
                    </LinearGradient>
                    <LinearGradient id="paint2_dark" x1="43" y1="41" x2="43" y2="98" gradientUnits="userSpaceOnUse">
                        <Stop stopColor="white" stopOpacity="0" />
                        <Stop offset="1" stopColor="white" stopOpacity="0.3" />
                    </LinearGradient>
                </Defs>
            </Svg>
        )
    }

    return (
        <Svg width={89} height={98} viewBox="0 0 86 98" fill="none">
            <Rect
                x="0.5"
                y="12.5"
                width="85"
                height="85"
                rx="13.5"
                fill="#F5F5F5"
                stroke="url(#paint0_light)"
            />
            <Path
                d="M56.9629 4.78802C55.6594 3.24937 53.578 2.16378 51.42 1.40578C46.0749 -0.468594 40.2122 -0.468594 34.8671 1.40578C32.7092 2.16378 30.6277 3.24937 29.3242 4.78802V21.3856C29.3242 21.3856 31.2752 23.1258 34.3971 24.5895L34.8496 27.2939C35.0157 28.2877 35.8571 29.0143 36.8414 29.0143C37.3041 29.0143 37.6789 29.3983 37.6789 29.8722V56.3517L43.0131 61.5589L47.4289 57.263L46.1929 55.1801L47.4289 54.0085L45.4302 51.5353L46.8596 49.8433V46.1985L44.7946 44.506L46.0653 42.5532L45.0487 41.1214L47.4283 38.5181V32.5296L48.7466 29.4796C48.8691 29.1973 49.1424 29.0149 49.444 29.0149C50.4283 29.0149 51.2697 28.2883 51.4359 27.2945L51.8883 24.5889C55.0085 23.1252 56.9612 21.3856 56.9612 21.3856V4.78802H56.9629ZM39.5636 5.6709C39.9752 5.24108 40.5547 4.98377 41.1801 4.98377H45.1065C46.3647 4.98377 47.3938 6.03044 47.3938 7.32688C47.3938 7.9751 47.1346 8.56117 46.723 8.98286C46.3034 9.41268 45.7393 9.67 45.1065 9.67H41.1801C39.9219 9.67 38.8928 8.62332 38.8928 7.32688C38.8928 6.67866 39.1519 6.09259 39.5636 5.6709Z"
                fill="#B9F736"
            />
            <G filter="url(#filter0_light)">
                <Path
                    d="M0 41H4.6554C7.46264 41 10.181 41.9842 12.3376 43.7813L17.1061 47.7551C19.6221 49.8518 22.7936 51 26.0687 51H58.0891C61.2681 51 64.3524 49.9181 66.8348 47.9322L72.213 43.6296C74.3408 41.9274 76.9845 41 79.7094 41H86V84C86 91.732 79.732 98 72 98H14C6.26802 98 0 91.732 0 84V41Z"
                    fill="url(#paint1_light)"
                />
                <Path
                    d="M4.65527 41.5C7.34547 41.5 9.95088 42.4429 12.0176 44.165L16.7861 48.1396C19.3919 50.311 22.6765 51.4999 26.0684 51.5H58.0889C61.3814 51.5 64.5764 50.3791 67.1475 48.3223L72.5254 44.0195C74.5643 42.3885 77.0979 41.5001 79.709 41.5H85.5V84C85.5 91.4558 79.4558 97.5 72 97.5H14C6.54416 97.5 0.5 91.4558 0.5 84V41.5H4.65527Z"
                    stroke="url(#paint2_light)"
                />
            </G>
            <Defs>
                <Filter
                    id="filter0_light"
                    x="-3"
                    y="38"
                    width="92"
                    height="63"
                    filterUnits="userSpaceOnUse"
                >
                    <FeFlood floodOpacity="0" result="BackgroundImageFix" />
                    <FeBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
                    <FeColorMatrix
                        in="SourceAlpha"
                        type="matrix"
                        values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                        result="hardAlpha"
                    />
                    <FeOffset dy="1" />
                    <FeGaussianBlur stdDeviation="0.5" />
                    <FeComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
                    <FeColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.49 0" />
                    <FeBlend mode="normal" in2="shape" result="effect1_innerShadow" />
                </Filter>
                <LinearGradient id="paint0_light" x1="43" y1="12" x2="43" y2="98" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="#8D8D8D" />
                    <Stop offset="1" stopColor="white" stopOpacity="0" />
                </LinearGradient>
                <LinearGradient id="paint1_light" x1="43" y1="41" x2="43" y2="98" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white" stopOpacity="0.5" />
                    <Stop offset="1" stopColor="#393939" stopOpacity="0.5" />
                </LinearGradient>
                <LinearGradient id="paint2_light" x1="43" y1="41" x2="43" y2="98" gradientUnits="userSpaceOnUse">
                    <Stop stopColor="white" stopOpacity="0" />
                    <Stop offset="1" stopColor="#D9D9D9" />
                </LinearGradient>
            </Defs>
        </Svg>
    )
}

export default AccessKeyIcon
