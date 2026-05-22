import React, {
    forwardRef,
    useCallback,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native'
import Constants from 'expo-constants'
import { WebView } from 'react-native-webview'

const CAPTCHA_ID = process.env.EXPO_PUBLIC_GEETEST_CAPTCHA_ID

const DEFAULT_TIMEOUT = 30000

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    loading: {
        width: 56,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
    },
    webview: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },
})

const createCaptchaHtml = ({ captchaId, lang, product }) => `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <style>
    html, body, #captcha { width: 100%; height: 100%; margin: 0; background: transparent; }
  </style>
  <script src="https://static.geetest.com/v4/gt4.js"></script>
</head>
<body>
  <div id="captcha"></div>
  <script>
    (function () {
      function post(type, payload) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || {} }));
      }

      function boot() {
        if (!window.initGeetest4) {
          post('error', { message: 'GeeTest script failed to load' });
          return;
        }

        window.initGeetest4(
          {
            captchaId: ${JSON.stringify(captchaId)},
            product: ${JSON.stringify(product)},
            language: ${JSON.stringify(lang)}
          },
          function (captchaObj) {
            captchaObj
              .onReady(function () {
                post('ready');
                captchaObj.showCaptcha();
              })
              .onSuccess(function () {
                post('success', captchaObj.getValidate());
              })
              .onError(function (error) {
                post('error', error);
              })
              .onClose(function () {
                post('close');
              });
          }
        );
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    })();
  </script>
</body>
</html>
`

const normalizeGeetestLang = (lang = '') => {
    const lowerLang = lang.toLowerCase()

    if (lowerLang.startsWith('zh')) return lowerLang.includes('tw') ? 'zho-tw' : 'zho'
    if (lowerLang.startsWith('ja')) return 'jpn'
    if (lowerLang.startsWith('ko')) return 'kor'
    if (lowerLang.startsWith('ru')) return 'rus'
    if (lowerLang.startsWith('pt')) return 'por'
    if (lowerLang.startsWith('es')) return 'spa'

    return 'eng'
}

const GeetestCaptcha = forwardRef(
    ({ lang = 'en', product = 'bind', timeout = DEFAULT_TIMEOUT }, ref) => {
        const [visible, setVisible] = useState(false)
        const [loading, setLoading] = useState(false)
        const pendingRef = useRef(null)
        const timeoutRef = useRef(null)

        const close = useCallback((value) => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current)
                timeoutRef.current = null
            }

            setVisible(false)
            setLoading(false)

            const pending = pendingRef.current
            pendingRef.current = null
            pending?.resolve(value)
        }, [])

        const html = useMemo(
            () =>
                createCaptchaHtml({
                    captchaId: CAPTCHA_ID,
                    lang: normalizeGeetestLang(lang),
                    product,
                }),
            [lang, product],
        )

        useImperativeHandle(
            ref,
            () => ({
                verify() {
                    if (!CAPTCHA_ID) {
                        console.warn(
                            '[GeetestCaptcha] EXPO_PUBLIC_GEETEST_CAPTCHA_ID is not configured',
                        )
                        return Promise.resolve({})
                    }

                    if (pendingRef.current) {
                        return pendingRef.current.promise
                    }

                    const promise = new Promise((resolve) => {
                        pendingRef.current = { resolve, promise: null }
                        setVisible(true)
                        setLoading(true)
                        timeoutRef.current = setTimeout(() => close(null), timeout)
                    })

                    pendingRef.current.promise = promise
                    return promise
                },
            }),
            [close, timeout],
        )

        const handleMessage = useCallback(
            (event) => {
                let message

                try {
                    message = JSON.parse(event.nativeEvent.data)
                } catch (error) {
                    console.warn('[GeetestCaptcha] invalid message:', error)
                    return
                }

                if (message.type === 'ready') {
                    setLoading(false)
                    return
                }

                if (message.type === 'success') {
                    close(message.payload || null)
                    return
                }

                if (message.type === 'close' || message.type === 'error') {
                    close(null)
                }
            },
            [close],
        )

        return (
            <Modal
                visible={visible}
                transparent
                animationType="fade"
                onRequestClose={() => close(null)}
            >
                <View style={styles.backdrop}>
                    <WebView
                        originWhitelist={['*']}
                        source={{ html, baseUrl: 'https://static.geetest.com' }}
                        javaScriptEnabled
                        domStorageEnabled
                        mixedContentMode="always"
                        onMessage={handleMessage}
                        onError={() => close(null)}
                        style={styles.webview}
                        containerStyle={styles.webview}
                        overScrollMode="never"
                    />
                    {loading && (
                        <View style={styles.loading}>
                            <ActivityIndicator color="#fff" />
                        </View>
                    )}
                </View>
            </Modal>
        )
    },
)

GeetestCaptcha.displayName = 'GeetestCaptcha'

export default GeetestCaptcha
