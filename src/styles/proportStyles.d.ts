import type { ImageStyle, TextStyle, ViewStyle } from 'react-native'

type RNStyle = ViewStyle | TextStyle | ImageStyle

type Num1To50 =
    | 1
    | 2
    | 3
    | 4
    | 5
    | 6
    | 7
    | 8
    | 9
    | 10
    | 11
    | 12
    | 13
    | 14
    | 15
    | 16
    | 17
    | 18
    | 19
    | 20
    | 21
    | 22
    | 23
    | 24
    | 25
    | 26
    | 27
    | 28
    | 29
    | 30
    | 31
    | 32
    | 33
    | 34
    | 35
    | 36
    | 37
    | 38
    | 39
    | 40
    | 41
    | 42
    | 43
    | 44
    | 45
    | 46
    | 47
    | 48
    | 49
    | 50

type FontNum = Exclude<Num1To50, 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11>

type ProportStyles = {
    [K in `fs${FontNum}`]: RNStyle
} & {
    [K in `fontSize${FontNum}`]: RNStyle
} & {
    [K in
        | `p${Num1To50}`
        | `pt${Num1To50}`
        | `pr${Num1To50}`
        | `pb${Num1To50}`
        | `pl${Num1To50}`
        | `ph${Num1To50}`
        | `pv${Num1To50}`
        | `m${Num1To50}`
        | `mt${Num1To50}`
        | `mv${Num1To50}`
        | `mh${Num1To50}`
        | `mr${Num1To50}`
        | `mb${Num1To50}`
        | `ml${Num1To50}`
        | `mx${Num1To50}`
        | `my${Num1To50}`
        | `gap${Num1To50}`
        | `rgap${Num1To50}`
        | `cgap${Num1To50}`
        | `br${Num1To50}`
        | `bw1`
        | `btw1`
        | `brw1`
        | `bbw1`
        | `blw1`
        | `bxw1`
        | `byw1`
        | `hairline`
        | `hairlineTop`
        | `hairlineRight`
        | `hairlineBottom`
        | `hairlineLeft`
        | `paddingVertical${Num1To50}`
        | `paddingHorizontal${Num1To50}`
        | `paddingVertica${Num1To50}`
        | `paddingHorizonta${Num1To50}`]: RNStyle
} & {
    [K in
        | `w${Num1To50}`
        | `h${Num1To50}`
        | `wh${Num1To50}`
        | `minW${Num1To50}`
        | `maxW${Num1To50}`
        | `minH${Num1To50}`
        | `maxH${Num1To50}`
        | `lh${FontNum}`
        | `lht${FontNum}`
        | `lhn${FontNum}`
        | `lhl${FontNum}`]: RNStyle
}

export declare const proportStyles: ProportStyles
export default proportStyles
