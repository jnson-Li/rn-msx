import React, { useCallback, useState, useEffect } from 'react'
import { Text, View, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import { languageList } from '@/assets/locales/language'
import { useSelector, useDispatch } from 'react-redux'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'
import { Spinner } from '@/components/ui/spinner'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/useToast.jsx'
import AsyncStorage from '@react-native-async-storage/async-storage'

const wait = (timeout) => {
    return new Promise((resolve) => {
        setTimeout(resolve, timeout)
    })
}

const ChangeLanguage = ({ navigation }) => {
    const dispatch = useDispatch()
    const { language } = useSelector((state) => state.user)
    const { t, i18n } = useTranslation()
    const toast = useToast()

    const [currentLanguage, setCurrentLanguage] = useState({ id: 'en', title: 'English' })
    const [loading, setLoading] = useState(false)
    useEffect(() => {
        const updateLanguage = async () => {
            if (language.id !== currentLanguage.id) {
                setCurrentLanguage(language)
                await AsyncStorage.setItem('language', JSON.stringify(language))
            }
        }

        updateLanguage()
    }, [])

    const changeLanguageHandler = async (item) => {
        setLoading(true)
        setCurrentLanguage(item)

        try {
            await wait(500)
            await i18n.changeLanguage(item.id)
            setLoading(false)
            navigation.goBack()
            dispatch(setLanguage(item))
        } catch (error) {
            setCurrentLanguage(language)
            setLoading(false)
            toast.show({
                message: 'Failed to change language. Please try again.',
                type: 'error',
                duration: 2000,
                position: 'top',
                offset: -20,
            })
            console.error('Language change error:', error)
        }
    }

    return (
        <VStack className="w-full h-full p-4 ">
            {languageList.map((item) => (
                <TouchableOpacity
                    className="w-full h-14 flex-row justify-between items-center bg-[--bg-color] "
                    onPress={() => {
                        changeLanguageHandler(item)
                    }}
                    key={item.id}
                    disabled={loading}
                >
                    <Text
                        className={`${currentLanguage.id == item.id ? 'text-[--color-text] font-medium' : 'text-[--color-text-weak]'} text-lg`}
                    >
                        {item.title}
                    </Text>
                    {currentLanguage.id == item.id && (
                        <Icon size={20} className=" text-[--color-text]" icon="&#xe65c;" />
                    )}
                </TouchableOpacity>
            ))}
            {loading && <Spinner size="large" color="grey" className="absolute top-1/3 left-1/2" />}
        </VStack>
    )
}

export default ChangeLanguage
