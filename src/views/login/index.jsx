import { useState, useEffect } from 'react'
import { getAuth, onAuthStateChanged, signInWithPhoneNumber } from '@react-native-firebase/auth'
import { Button, ButtonText, ButtonSpinner, ButtonIcon, ButtonGroup } from '@/components/ui/button'
import { Input, InputField, HStack, VStack } from '@/components/ui'
import { jsTheme } from '@/theme/jstheme'
import { useSelector, useDispatch } from 'react-redux'
import { Text } from 'react-native'
import AppleSignIn from './components/AppleSignIn'
import PhoneSignIn from './components/PhoneSingnIn'
const Login = () => {
    return (
        <VStack className="w-full">
            <PhoneSignIn />
            {/* <AppleSignIn /> */}
        </VStack>
    )
}
export default Login
