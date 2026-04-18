import { useCallback, useEffect, useRef, useState } from 'react'
import { View, Text, Image } from 'react-native'
import { useSelector } from 'react-redux'
import WalletH5Page from './components/WalletH5Page'
import UnDevelopDark from '@/assets/images/undeveloped/undevelop_dark.png'
import UnDevelopLight from '@/assets/images/undeveloped/undevelop_light.png'
import { ComingSoonIcon } from '@/assets/icon'
import { getUserType } from '@/api/auth'
import { useTranslation } from 'react-i18next'
import { proportStyles } from '@/styles/proportStyles'
import { useFocusEffect, useIsFocused } from '@react-navigation/core'
export default function Wallet() {
    const userInfo = useSelector((state) => state.user.userInfo)
    const [userType, setUserType] = useState(null)
    const { theme } = useSelector((state) => state.user)
    const isFocused = useIsFocused()
    const { t } = useTranslation()

    useEffect(() => {
        getUserType({ email: userInfo?.email })
            .then((res) => {
                console.log('[ getUserType ] >', res)
                setUserType(res.data?.userType)
            })
            .catch((err) => {
                console.log('获取用户来源失败', err)
            })
    }, [isFocused, userInfo?.email])

    // 确保获取到用户类型
    if (!userType) return null

    if (userType === 2) {
        return <WalletH5Page />
    }

    return (
        <View className="flex-1 px-[20px]">
            <View className="flex-1 flex-col items-center justify-center">
                {/* <Image
                    source={theme === 'dark' ? UnDevelopDark : UnDevelopLight}
                    style={{ width: 130, height: 130 }}
                    resizeMode="contain"
                /> */}
                <ComingSoonIcon size={100} />
                <Text
                    style={{ width: '70%', ...proportStyles.fontSize14, ...proportStyles.mt17 }}
                    className="text-center font-[400] text-[--color-text-subtle]"
                >
                    {t('stonks_service_not_activated')}
                </Text>
            </View>
        </View>
    )
}
