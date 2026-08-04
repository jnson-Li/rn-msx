import { KeyIcon, ThreeDotsIcon } from '@/assets/icon'
import AppText from '@/components/AppText'
import { scale } from '@/utils/size-matters'
import { formatRelativeTime, getFormatTimeStr } from '@/utils/data'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'

const styles = StyleSheet.create({
    key: {
        paddingHorizontal: scale(20),
        paddingVertical: scale(16),
        flexDirection: 'row',
    },
    keyIcon: {
        width: scale(20),
        height: scale(20),
        marginRight: scale(6),
    },
    keyName: {
        marginBottom: scale(4),
    },
    keyNameFont: {
        fontSize: scale(15),
    },
    keyDetailFont: {
        fontSize: scale(12),
    },
})

type PassKeyData = {
    id: number
    credentialId: string
    name: string
    deviceType: string
    signCount: number
    backupEligible: boolean
    backupState: boolean
    lastUsedAt: number
    createdAt: number
}

type PassKeyItemProps = {
    passkey: PassKeyData
    onPressMenu?: () => void
}

export default function PassKeyItem({ passkey, onPressMenu }: PassKeyItemProps) {
    const { t } = useTranslation()

    return (
        <View style={styles.key}>
            <View className="items-center" style={styles.keyIcon}>
                <KeyIcon />
            </View>
            <View className="flex-1">
                <AppText
                    style={styles.keyName}
                    className="text-[--color-text]"
                    fontFamily="semibold"
                >
                    {passkey.name}
                </AppText>
                <AppText className="text-[--color-text-weak]" style={styles.keyDetailFont}>
                    {t('passkey_item_created_at', {
                        date: getFormatTimeStr(passkey.createdAt * 1000, 'YYYY/MM/DD HH:mm:ss'),
                    })}
                </AppText>
                <AppText className="text-[--color-text-weak]" style={styles.keyDetailFont}>
                    {t('passkey_item_last_used_at', {
                        date: formatRelativeTime(passkey.lastUsedAt * 1000, t),
                    })}
                </AppText>
            </View>
            <Pressable onPress={onPressMenu} hitSlop={8}>
                <ThreeDotsIcon />
            </Pressable>
        </View>
    )
}
