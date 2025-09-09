import React, { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import * as Google from 'expo-auth-session/providers/google'
import * as WebBrowser from 'expo-web-browser'

import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
WebBrowser.maybeCompleteAuthSession()
const EmailSignIn = () => {
    const [userInfo, setUserInfo] = useState({})

    const [request, response, promptAsync] = Google.useAuthRequest({
        expoClientId: '32fcdd45-03db-4e48-9dfa-999bef44bc55',
        iosClientId: '864872186706-ho25oo1hklbkle74afgc6na2avq0nop0.apps.googleusercontent.com',
        androidClientId: '864872186706-63p98u4a0f4l8r26u5id3nk5n7vu4h7d.apps.googleusercontent.com',
        webClientId: '864872186706-bjh5hq3eqfd92q0cu37scechakb1eo5g.apps.googleusercontent.com',
    })
    console.log('[ langyage ] >', language)
    useEffect(() => {
        // console.log('HomePage', request, response)
        if (response?.type === 'success') {
            const { authentication } = response
            console.log('Access Token:', response.authentication.accessToken)
            // 使用 authentication.accessToken 获取用户信息
            fetchUserInfo(authentication.accessToken).catch((error) =>
                console.error('Fetch user failed:', error),
            )
        } else if (response?.type === 'error') {
            console.error('Google Auth Error:', response.error)
        }
    }, [response])

    const fetchUserInfo = async (token) => {
        const response = await fetch('https://www.googleapis.com/userinfo/v2/me', {
            headers: { Authorization: `Bearer ${token}` },
        })
        const userInfo = await response.json()
        if (userInfo.id) {
            console.log('谷歌登录成功', userInfo)
            showAlert('谷歌登录成功')
            setUserInfo(userInfo)
        }
    }

    return (
        <VStack className="w-full">
            {userInfo?.id ? (
                <VStack>
                    <HStack className="w-full bg-[--bg-color] items-center gap-2 px-4">
                        <Image
                            source={userInfo?.picture || avatar}
                            style={{
                                width: 50,
                                height: 50,
                                borderRadius: 30,
                            }}
                            contentFit="contain"
                        />
                        <VStack>
                            <Text className="text-[--color-text] text-lg">
                                姓名：{userInfo?.name}
                            </Text>
                            <Text className="text-[--color-text] text-lg">ID：{userInfo?.id}</Text>
                        </VStack>
                    </HStack>
                    <TouchableOpacity
                        disabled={!request}
                        className="items-center justify-center mt-6  border border-[--color-text] w-full h-12 px-4 rounded-full "
                        onPress={() => {
                            setUserInfo({})
                        }}
                    >
                        <Text className="text-[--color-text] text-lg">退出登录</Text>
                    </TouchableOpacity>
                </VStack>
            ) : (
                <TouchableOpacity
                    disabled={!request}
                    className="items-center justify-center  border border-[--color-text] w-full h-12 px-4 rounded-full "
                    onPress={() => {
                        // open({ view: 'Account' })
                        // open({ view: 'Connect' })
                        // connectWellet()
                        promptAsync()
                    }}
                >
                    <Text className="text-[--color-text] text-lg">Google 登录</Text>
                </TouchableOpacity>
            )}
        </VStack>
    )
}
export default EmailSignIn
