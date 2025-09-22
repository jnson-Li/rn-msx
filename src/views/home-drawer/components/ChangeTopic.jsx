import { useState, useEffect } from 'react'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/Icon'
import { setTheme, setFollowTheSystem } from '@/store/slices/userslices'
import { Spinner } from '@/components/ui/spinner'
import { useToast } from '@/hooks/useToast.jsx'

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}
const ChangeTopic = () => {
    const { t, i18n } = useTranslation()
    const { theme, followTheSystem } = useSelector((state) => state.user)
    const dispatch = useDispatch()
    const [loading, setLoading] = useState(false)
    const toast = useToast()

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

    const changeThemes = async (item) => {
        setLoading(true)
        try {
            await wait(500)
            await dispatch(setFollowTheSystem(item.id))
            if (item.id !== 'auto') {
                if (item.id === theme) return
                dispatch(setTheme(item.id))
            }
        } catch (error) {
            setLoading(false)
            toast.show({
                message: 'Failed to change theme. Please try again.',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            console.error('Language change error:', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <VStack className="w-full h-full p-4 pt-6">
            {themeType.map((item) => (
                <TouchableOpacity
                    className="flex-row items-center justify-between w-full h-12 "
                    onPress={() => {
                        changeThemes(item)
                    }}
                    key={item.id}
                    disabled={loading}
                >
                    <Text
                        className={`${followTheSystem == item.id ? 'text-[--color-text] ' : 'text-[--color-text-subtle]'} font-medium text-lg`}
                    >
                        {item.title}
                    </Text>
                    {followTheSystem == item.id && (
                        <Icon size={20} className=" text-[--color-text]" icon="&#xe65c;" />
                    )}
                </TouchableOpacity>
            ))}
            {loading && <Spinner size="large" color="grey" className="absolute top-1/3 left-1/2" />}
        </VStack>
    )
}
export default ChangeTopic
