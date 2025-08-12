import React from 'react'
import { AppleButton, appleAuth } from '@invertase/react-native-apple-authentication'
import {
    AppleAuthProvider,
    getAuth,
    signInWithCredential,
    revokeToken,
} from '@react-native-firebase/auth'

async function revokeSignInWithAppleToken() {
    // Get an authorizationCode from Apple
    const { authorizationCode } = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.REFRESH,
    })

    // Ensure Apple returned an authorizationCode
    if (!authorizationCode) {
        throw new Error('Apple Revocation failed - no authorizationCode returned')
    }

    // Revoke the token
    return revokeToken(getAuth(), authorizationCode)
}
async function onAppleButtonPress() {
    // Start the sign-in request
    const appleAuthRequestResponse = await appleAuth.performRequest({
        requestedOperation: appleAuth.Operation.LOGIN,
        // As per the FAQ of react-native-apple-authentication, the name should come first in the following array.
        // See: https://github.com/invertase/react-native-apple-authentication#faqs
        requestedScopes: [appleAuth.Scope.FULL_NAME, appleAuth.Scope.EMAIL],
    })

    // Ensure Apple returned a user identityToken
    if (!appleAuthRequestResponse.identityToken) {
        throw new Error('Apple Sign-In failed - no identify token returned')
    }

    // Create a Firebase credential from the response
    const { identityToken, nonce } = appleAuthRequestResponse
    const appleCredential = AppleAuthProvider.credential(identityToken, nonce)

    // Sign the user in with the credential
    return signInWithCredential(getAuth(), appleCredential)
}
const AppleSignIn = () => {
    return (
        <AppleButton
            buttonStyle={AppleButton.Style.WHITE}
            buttonType={AppleButton.Type.SIGN_IN}
            style={{
                height: 45,
                width: '100%',
            }}
            onPress={() => onAppleButtonPress().then(() => console.log('Apple sign-in complete!'))}
        />
    )
}
export default AppleSignIn
