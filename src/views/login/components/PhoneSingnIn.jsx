import { useState, useEffect } from 'react'
import { getAuth, onAuthStateChanged, signInWithPhoneNumber } from '@react-native-firebase/auth'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text } from 'react-native'

const PhoneSignIn = () => {
    // If null, no SMS has been sent
    const [confirm, setConfirm] = useState(null)
    const [isFocus, setIsFocus] = useState(false)
    const theme = useSelector((state) => state.user.theme)

    // verification code (OTP - One-Time-Passcode)
    const [code, setCode] = useState('')
    const [loginStatus, setLoginStatus] = useState(false)
    const [phoneNumber, setPhoneNumber] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)
    const [codeLoading, setCodeLoading] = useState(false)
    // Handle login
    function handleAuthStateChanged(user) {
        if (user) {
            // console.log('[ 手机号码登录成功 ] >', user)
            setLoginStatus(true)
            // Some Android devices can automatically process the verification code (OTP) message, and the user would NOT need to enter the code.
            // Actually, if he/she tries to enter it, he/she will get an error message because the code was already used in the background.
            // In this function, make sure you hide the component(s) for entering the code and/or navigate away from this screen.
            // It is also recommended to display a message to the user informing him/her that he/she has successfully logged in.
        }
    }

    useEffect(() => {
        const subscriber = onAuthStateChanged(getAuth(), handleAuthStateChanged)
        return subscriber // unsubscribe on unmount
    }, [])

    // Handle the button press
    async function handleSignInWithPhoneNumber() {
        setLoginLoading(true)
        try {
            const confirmation = await signInWithPhoneNumber(getAuth(), '+86' + phoneNumber)
            setConfirm(confirmation)
            console.log('[ confirmation ] >', confirmation)
        } catch (error) {
            console.error('登录失败', error)
        } finally {
            setLoginLoading(false)
        }
    }

    async function confirmCode() {
        setCodeLoading(true)
        try {
            await confirm.confirm(code)
        } catch (error) {
            console.error('Invalid code.')
        } finally {
            setCodeLoading(false)
        }
    }

    return (
        <VStack className="w-full">
            <VStack>
                <Text className="text-[--color-text-subtle]">手机号</Text>
                <Input
                    className={`mb-4 rounded-sm h-12 bg-[--color-background-primary100] mt-2 ${isFocus ? '' : 'border-0'} `}
                    variant="outline"
                    size="md"
                    isDisabled={false}
                    isInvalid={false}
                    isReadOnly={false}
                    onFocus={() => setIsFocus(true)}
                    onBlur={() => setIsFocus(false)}
                >
                    <InputField
                        className="text-[--color-text-subtle]"
                        placeholderTextColor={
                            theme == 'dark'
                                ? jsTheme.dark.colorTextSubtle
                                : jsTheme.light.colorTextSubtle
                        }
                        placeholder={'请输入手机号码'}
                        value={phoneNumber}
                        onChangeText={(text) => setPhoneNumber(text)}
                    />
                </Input>
                <Button
                    className="w-full h-14 rounded-full my-4 px-4 bg-[--color-text] items-center justify-center"
                    onPress={() => {
                        handleSignInWithPhoneNumber()
                    }}
                    disabled={loginLoading}
                >
                    {loginLoading && <ButtonSpinner color={'#d9d9d9'} />}

                    <ButtonText className="text-[--color-text-high] text-lg">继续</ButtonText>
                </Button>
            </VStack>
            {confirm !== null ? (
                <HStack className="items-center justify-center w-full h-16 gap-4">
                    <Input
                        className={`w-40 rounded-sm bg-[--color-background-primary100] ${isFocus ? '' : 'border-0'} `}
                        variant="outline"
                        size="md"
                        isDisabled={false}
                        isInvalid={false}
                        isReadOnly={false}
                        onFocus={() => setIsFocus(true)}
                        onBlur={() => setIsFocus(false)}
                    >
                        <InputField
                            className="text-[--color-text-subtle]"
                            placeholderTextColor={
                                theme == 'dark'
                                    ? jsTheme.dark.colorTextSubtle
                                    : jsTheme.light.colorTextSubtle
                            }
                            placeholder={'请输入验证码'}
                            value={code}
                            onChangeText={(text) => setCode(text)}
                        />
                    </Input>
                    <Button
                        className=" rounded-lg my-4 px-4 bg-[--color-text] items-center justify-center"
                        onPress={() => {
                            confirmCode()
                        }}
                        disabled={codeLoading}
                    >
                        {codeLoading && <ButtonSpinner color={'#d9d9d9'} />}

                        <ButtonText className="text-[--color-text-high] text-lg">
                            确认验证码
                        </ButtonText>
                    </Button>
                </HStack>
            ) : (
                ''
            )}
        </VStack>
    )
}
export default PhoneSignIn
