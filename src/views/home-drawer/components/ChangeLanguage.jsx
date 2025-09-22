import React, { useRef, useState, useEffect } from 'react'
import { Text, View, TouchableOpacity, StyleSheet } from 'react-native'
import { setTheme, setLanguage } from '@/store/slices/userslices'
import { languageList } from '@/assets/locales/language'
import { useSelector, useDispatch } from 'react-redux'
import { HStack, VStack } from '@/components/ui'
import Icon from '@/components/Icon'

const ChangeLanguage = () => {
    const dispatch = useDispatch()
    const { language } = useSelector((state) => state.user)

    const [currentLanguage, setCurrentLanguage] = useState({ id: 'en', title: 'English' })

    useEffect(() => {
        if (language.id !== currentLanguage.id) {
            setCurrentLanguage(language)
        }
    }, [])

    const changeLanguageHandler = (item) => {
        setCurrentLanguage(item)
        dispatch(setLanguage(item))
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
        </VStack>
    )
}
export default ChangeLanguage
