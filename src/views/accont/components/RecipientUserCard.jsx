import React from 'react'
import { View, Image, Pressable, StyleSheet } from 'react-native'
import { useSelector } from 'react-redux'
import AppText from '@/components/AppText'
import { CloseIcon } from '@/assets/icon'
import { jsTheme } from '@/theme/jstheme'
import { proportStyles } from '@/styles/proportStyles'
import { ps } from '@/utils/size-matters'
import Avatar from '@/assets/images/assetselector/avatar.png'

/**
 * 内部转账收款人回显卡片（找到后替换输入框）
 * @param {string} [title] 主文案；邮箱查询时传邮箱，否则默认 `UID: {uid}`
 */
export default function RecipientUserCard({ uid, nickname, avatar, title, onClear }) {
    const { theme } = useSelector((state) => state.user)
    const palette = jsTheme[theme]
    const primaryText = title || `UID: ${uid}`

    return (
        <View
            className="flex-row items-center"
            style={[styles.card, { backgroundColor: palette.colorBgRh }]}
        >
            <View
                style={[
                    styles.avatarWrap,
                    { backgroundColor: palette.colorBackgroundPrimary100 },
                ]}
            >
                {avatar ? (
                    <Image source={{ uri: avatar }} style={styles.avatar} />
                ) : (
                    <Image source={Avatar} style={styles.avatar} />
                )}
            </View>

            <View style={styles.info}>
                <AppText
                    fontFamily="medium"
                    className="text-[--color-text] font-[500]"
                    style={proportStyles.fs14}
                    useFontForAllLanguages
                    numberOfLines={1}
                >
                    {primaryText}
                </AppText>
                {!!nickname && (
                    <AppText
                        fontFamily="regular"
                        className="text-[--color-text-subtle] font-[400]"
                        style={[proportStyles.fs12, proportStyles.mt4]}
                        useFontForAllLanguages
                        numberOfLines={1}
                    >
                        {nickname}
                    </AppText>
                )}
            </View>

            {!!onClear && (
                <Pressable hitSlop={8} onPress={onClear} style={styles.clearBtn}>
                    <CloseIcon size={ps(16)} />
                </Pressable>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    card: {
        borderRadius: ps(8),
        paddingHorizontal: ps(14),
        paddingVertical: ps(12),
        minHeight: ps(48),
    },
    avatarWrap: {
        width: ps(36),
        height: ps(36),
        borderRadius: ps(18),
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginRight: ps(10),
    },
    avatar: {
        width: '100%',
        height: '100%',
    },
    info: {
        flex: 1,
    },
    clearBtn: {
        marginLeft: ps(8),
        justifyContent: 'center',
        alignItems: 'center',
    },
})
