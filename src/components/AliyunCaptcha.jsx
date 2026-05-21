import React, {
    forwardRef,
    useCallback,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from 'react'
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native'
import { WebView } from 'react-native-webview'
import { getAliyunCaptchaConfig, normalizeAliyunCaptchaLang } from '@/utils/aliyun-captcha'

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

const createCaptchaHtml = ({ prefix, sceneId, region, lang }) => `
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <style>
    html, body, #captcha-element {
      width: 100%;
      height: 100%;
      margin: 0;
      background: transparent;
    }
    #captcha-button {
      position: fixed;
      left: -9999px;
      top: -9999px;
      width: 1px;
      height: 1px;
      opacity: 0;
    }
  </style>
  <script>
    window.AliyunCaptchaConfig = {
      region: ${JSON.stringify(region)},
      prefix: ${JSON.stringify(prefix)}
    };
  </script>
  <script src="https://o.alicdn.com/captcha-frontend/aliyunCaptcha/AliyunCaptcha.js"></script>
</head>
<body>
  <div id="captcha-element"></div>
  <button id="captcha-button" type="button">verify</button>
  <script>
    (function () {
      var clicked = false;

      function post(type, payload) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || {} }));
      }

      function openCaptcha(instance) {
        if (clicked) return;
        clicked = true;

        if (instance && typeof instance.show === 'function') {
          instance.show();
          return;
        }

        var button = document.getElementById('captcha-button');
        if (button) button.click();
      }

      function boot() {
        if (!window.initAliyunCaptcha) {
          post('error', { message: 'Aliyun CAPTCHA script failed to load' });
          return;
        }

        window.initAliyunCaptcha({
          SceneId: ${JSON.stringify(sceneId)},
          prefix: ${JSON.stringify(prefix)},
          mode: 'popup',
          element: '#captcha-element',
          button: '#captcha-button',
          language: ${JSON.stringify(lang)},
          slideStyle: {
            width: 320,
            height: 40
          },
          captchaVerifyCallback: function (captchaVerifyParam) {
            post('success', {
              captchaVerifyParam: captchaVerifyParam,
              sceneId: ${JSON.stringify(sceneId)}
            });

            return Promise.resolve({
              captchaResult: true,
              bizResult: true
            });
          },
          onBizResultCallback: function () {},
          onClose: function () {
            post('close');
          },
          getInstance: function (instance) {
            post('ready');
            setTimeout(function () {
              openCaptcha(instance);
            }, 0);
          }
        });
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

const AliyunCaptcha = forwardRef(({ lang = 'en', timeout = DEFAULT_TIMEOUT }, ref) => {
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

    const config = useMemo(() => getAliyunCaptchaConfig(), [])
    const html = useMemo(
        () =>
            createCaptchaHtml({
                ...config,
                lang: normalizeAliyunCaptchaLang(lang),
            }),
        [config, lang],
    )

    useImperativeHandle(
        ref,
        () => ({
            verify() {
                if (!config.prefix || !config.sceneId || !config.region) {
                    console.warn('[AliyunCaptcha] CAPTCHA config is incomplete')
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
        [close, config, timeout],
    )

    const handleMessage = useCallback(
        (event) => {
            let message

            try {
                message = JSON.parse(event.nativeEvent.data)
            } catch (error) {
                console.warn('[AliyunCaptcha] invalid message:', error)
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
                    source={{ html, baseUrl: 'https://o.alicdn.com' }}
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
})

AliyunCaptcha.displayName = 'AliyunCaptcha'

export default AliyunCaptcha
