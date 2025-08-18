import { useState, useEffect } from 'react'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import { setTheme, setFollowTheSystem } from '@/store/slices/userslices'

const ChangeTopic = () => {
    const { t, i18n } = useTranslation()
    const { theme, followTheSystem } = useSelector((state) => state.user)
    const dispatch = useDispatch()

    // const [currentTheme, setCurrentTheme] = useState(theme)
    const themeType = [
        {
            id: 'auto',
            title: t('follow_the_system'),
        },
        {
            id: 'light',
            title: t('daytime_mode'),
        },
        {
            id: 'dark',
            title: t('night_mode'),
        },
    ]

    return (
        <VStack className="w-full pt-6">
            {themeType.map((item) => (
                <TouchableOpacity
                    className="w-full h-12 flex-row justify-between items-center px-4 bg-[--bg-color] "
                    onPress={() => {
                        dispatch(setFollowTheSystem(item.id))
                        if (item.id !== 'auto') {
                            if (item.id === theme) return
                            dispatch(setTheme(item.id))
                        }
                    }}
                    key={item.id}
                >
                    <Text
                        className={`${followTheSystem == item.id ? 'text-[--color-text] font-medium' : 'text-[--color-text-weak]'} text-lg`}
                    >
                        {item.title}
                    </Text>
                    {followTheSystem == item.id && (
                        <Icon size={20} className=" text-[--color-text]" icon="&#xe65c;" />
                    )}
                </TouchableOpacity>
            ))}
        </VStack>
    )
}
export default ChangeTopic
