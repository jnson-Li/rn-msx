import React, { useMemo, useState } from 'react'
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native'
import { useSelector } from 'react-redux'

import {
    openAccountAuthBridge,
    OpenAccountAuthBridgeError,
    type OpenAccountAuthBridge,
    type OpenAccountAuthResult,
} from '@/bridges/open-account-auth'
import { jsTheme } from '@/theme/jstheme'

type DemoStatus = 'idle' | 'loading' | 'success' | 'error'

interface ThirdPartyLoginMockProps {
    openAccountAuth: OpenAccountAuthBridge
}

function formatJson(value: unknown) {
    return JSON.stringify(value, null, 2)
}

function buildMockServerPayload(result: OpenAccountAuthResult, state: string) {
    return {
        endpoint: 'POST https://game.example.com/api/open-login',
        body: {
            code: result.code,
            ...(state ? { state } : {}),
        },
    }
}

function ThirdPartyLoginMock({ openAccountAuth }: ThirdPartyLoginMockProps) {
    const appTheme = useSelector((state: { user?: { theme?: string } }) => state.user?.theme)
    const colors = useMemo(() => jsTheme[appTheme === 'light' ? 'light' : 'dark'], [appTheme])
    const [appId, setAppId] = useState('demo_app_game')
    const [redirectUri, setRedirectUri] = useState('')
    const [state, setState] = useState(String(Date.now()))
    const [status, setStatus] = useState<DemoStatus>('idle')
    const [resultText, setResultText] = useState('')
    const [errorText, setErrorText] = useState('')

    async function handleLogin() {
        setStatus('loading')
        setResultText('')
        setErrorText('')

        try {
            const result = await openAccountAuth.requestOpenAccountAuth({
                appId,
                redirectUri: redirectUri.trim() || undefined,
                state,
            })
            const mockPayload = buildMockServerPayload(result, state)
            setResultText(
                formatJson({
                    authResult: result,
                    nextStepForThirdPartyServer: mockPayload,
                }),
            )
            setStatus('success')
        } catch (err) {
            const bridgeError = err as Error
            setErrorText(
                formatJson({
                    code:
                        err instanceof OpenAccountAuthBridgeError
                            ? err.code
                            : 'THIRD_PARTY_LOGIN_FAILED',
                    message: bridgeError.message,
                    statusCode:
                        err instanceof OpenAccountAuthBridgeError
                            ? err.statusCode
                            : undefined,
                }),
            )
            setStatus('error')
        }
    }

    function refreshState() {
        setState(String(Date.now()))
    }

    const cardStyle = [
        styles.card,
        {
            backgroundColor: colors.colorBgRh,
            borderColor: colors.colorBorderHeader3,
        },
    ]

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.bgColor }]}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
        >
            <View style={cardStyle}>
                <Text style={[styles.title, { color: colors.colorText }]}>第三方 RN 模块模拟</Text>
                <Text style={[styles.desc, { color: colors.colorTextWeak }]}>
                    该页面不读取宿主登录态，只通过宿主提供的 OpenAccountAuthBridge 获取一次性 code。
                </Text>

                <Text style={[styles.label, { color: colors.colorText }]}>appId</Text>
                <TextInput
                    value={appId}
                    onChangeText={setAppId}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="demo_app_game"
                    placeholderTextColor="#777"
                    style={[
                        styles.input,
                        {
                            color: colors.colorText,
                            borderColor: colors.colorBorderHeader3,
                            backgroundColor: colors.bgColor,
                        },
                    ]}
                />

                <Text style={[styles.label, { color: colors.colorText }]}>redirectUri（可选）</Text>
                <TextInput
                    value={redirectUri}
                    onChangeText={setRedirectUri}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="https://game.example.com/callback"
                    placeholderTextColor="#777"
                    style={[
                        styles.input,
                        {
                            color: colors.colorText,
                            borderColor: colors.colorBorderHeader3,
                            backgroundColor: colors.bgColor,
                        },
                    ]}
                />

                <View style={styles.labelRow}>
                    <Text style={[styles.label, styles.labelInline, { color: colors.colorText }]}>
                        state（可选）
                    </Text>
                    <Pressable onPress={refreshState}>
                        <Text style={styles.linkText}>刷新</Text>
                    </Pressable>
                </View>
                <TextInput
                    value={state}
                    onChangeText={setState}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                        styles.input,
                        {
                            color: colors.colorText,
                            borderColor: colors.colorBorderHeader3,
                            backgroundColor: colors.bgColor,
                        },
                    ]}
                />

                <Pressable
                    onPress={handleLogin}
                    disabled={status === 'loading'}
                    style={[styles.button, status === 'loading' && styles.buttonDisabled]}
                >
                    {status === 'loading' ? (
                        <ActivityIndicator color="#000" size="small" />
                    ) : (
                        <Text style={styles.buttonText}>调用 requestOpenAccountAuth</Text>
                    )}
                </Pressable>
            </View>

            {resultText ? (
                <View style={cardStyle}>
                    <Text style={[styles.sectionTitle, { color: colors.colorText }]}>成功结果</Text>
                    <Text style={styles.codeBlock}>{resultText}</Text>
                </View>
            ) : null}

            {errorText ? (
                <View style={cardStyle}>
                    <Text style={[styles.sectionTitle, { color: colors.colorText }]}>错误结果</Text>
                    <Text style={[styles.codeBlock, styles.errorBlock]}>{errorText}</Text>
                </View>
            ) : null}
        </ScrollView>
    )
}

export default function ThirdPartyAccountAuthDemo() {
    return <ThirdPartyLoginMock openAccountAuth={openAccountAuthBridge} />
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 16,
        gap: 14,
    },
    card: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 8,
    },
    desc: {
        fontSize: 13,
        lineHeight: 19,
        marginBottom: 16,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 8,
    },
    labelInline: {
        marginBottom: 0,
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
        marginBottom: 8,
    },
    input: {
        height: 44,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        marginBottom: 14,
        fontSize: 14,
    },
    linkText: {
        color: '#6BAE12',
        fontSize: 13,
        fontWeight: '600',
    },
    button: {
        height: 46,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#BCFF2F',
        marginTop: 4,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    buttonText: {
        color: '#000',
        fontSize: 15,
        fontWeight: '700',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 10,
    },
    codeBlock: {
        fontFamily: 'Courier',
        fontSize: 12,
        lineHeight: 18,
        color: '#BCFF2F',
        backgroundColor: '#111',
        borderRadius: 10,
        padding: 12,
        overflow: 'hidden',
    },
    errorBlock: {
        color: '#FF8A8A',
    },
})
